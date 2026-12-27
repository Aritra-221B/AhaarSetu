import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OtpUnavailableError, sendOtp, verifyOtp } from '@/lib/otp';

const fetchMock = vi.fn<typeof fetch>();
const respond = (status: number, body: unknown) => fetchMock.mockResolvedValueOnce(Response.json(body, { status }));

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
  vi.stubEnv('TWILIO_AUTH_TOKEN', 'secret');
  vi.stubEnv('TWILIO_VERIFY_SERVICE_SID', 'VA123');
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Twilio Verify', () => {
  it('sends an SMS to the +91 number', async () => {
    respond(201, { status: 'pending' });
    await sendOtp('9876543210');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://verify.twilio.com/v2/Services/VA123/Verifications');
    expect(init?.headers).toEqual({ Authorization: `Basic ${btoa('AC123:secret')}` });
    expect(String(init?.body)).toBe('To=%2B919876543210&Channel=sms');
  });

  it('accepts only an approved code', async () => {
    respond(200, { status: 'approved' });
    expect(await verifyOtp('9876543210', '123456')).toBe(true);
    respond(200, { status: 'pending' });
    expect(await verifyOtp('9876543210', '654321')).toBe(false);
  });

  it.each([404, 429])('treats HTTP %i on a check as a failed code', async (status) => {
    respond(status, { code: 1 });
    expect(await verifyOtp('9876543210', '123456')).toBe(false);
  });

  it('reports bad credentials and network errors as unavailable', async () => {
    respond(401, { code: 20003 });
    await expect(sendOtp('9876543210')).rejects.toThrow(OtpUnavailableError);
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));
    await expect(verifyOtp('9876543210', '123456')).rejects.toThrow(OtpUnavailableError);
  });
});

describe('without Twilio credentials', () => {
  beforeEach(() => {
    vi.stubEnv('TWILIO_ACCOUNT_SID', '');
    vi.stubEnv('TWILIO_AUTH_TOKEN', '');
    vi.stubEnv('TWILIO_VERIFY_SERVICE_SID', '');
  });

  it('accepts the fixed code in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(await verifyOtp('9876543210', '000000')).toBe(true);
    expect(await verifyOtp('9876543210', '111111')).toBe(false);
  });

  it('never accepts the fixed code in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(verifyOtp('9876543210', '000000')).rejects.toThrow(OtpUnavailableError);
  });

  it('rejects a partial configuration even in development', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('TWILIO_ACCOUNT_SID', 'AC123');
    await expect(sendOtp('9876543210')).rejects.toThrow(OtpUnavailableError);
  });
});

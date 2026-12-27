const DEV_CODE = '000000';

export class OtpUnavailableError extends Error {}

function twilioConfig() {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const serviceSid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (accountSid && authToken && serviceSid) return { accountSid, authToken, serviceSid };

  const isUnset = !accountSid && !authToken && !serviceSid;
  if (isUnset && process.env.NODE_ENV === 'development') return null;
  throw new OtpUnavailableError('Twilio Verify is not configured. Set the TWILIO_* environment variables.');
}

async function twilioRequest(
  config: NonNullable<ReturnType<typeof twilioConfig>>,
  path: 'Verifications' | 'VerificationCheck',
  params: Record<string, string>,
) {
  try {
    return await fetch(`https://verify.twilio.com/v2/Services/${config.serviceSid}/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64')}`,
      },
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    throw new OtpUnavailableError('Could not reach Twilio Verify.', { cause: error });
  }
}

async function twilioError(response: Response) {
  const body = await response.json().catch(() => null);
  return new OtpUnavailableError(`Twilio Verify failed: HTTP ${response.status}, code ${body?.code ?? 'unknown'}.`);
}

const toE164 = (phone: string) => `+91${phone}`;

/** Texts a verification code to a 10-digit Indian mobile number. */
export async function sendOtp(phone: string): Promise<void> {
  const config = twilioConfig();
  if (!config) {
    console.info(`[dev] Twilio is not configured; use code ${DEV_CODE}.`);
    return;
  }
  const response = await twilioRequest(config, 'Verifications', { To: toE164(phone), Channel: 'sms' });
  if (!response.ok) throw await twilioError(response);
}

/** Checks a code. A correct code can only be used once. */
export async function verifyOtp(phone: string, code: string): Promise<boolean> {
  const config = twilioConfig();
  if (!config) return code === DEV_CODE;

  const response = await twilioRequest(config, 'VerificationCheck', { To: toE164(phone), Code: code });
  // 404: expired, already used or never sent. 429: too many wrong codes for this verification.
  if (response.status === 404 || response.status === 429) return false;
  if (!response.ok) throw await twilioError(response);
  const body = await response.json();
  return body.status === 'approved';
}

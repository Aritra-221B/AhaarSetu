import { describe, expect, it } from 'vitest';
import { evaluateAnimal, evaluateTreatment, isBanned, type Product, type Species } from '@/lib/compliance';
import { addDays, formatAge, isIsoDate, today } from '@/lib/dates';
import { newPassportCode } from '@/lib/passport-code';
import { parsePassportCode } from '@/lib/passport-link';

const GIVEN = '2026-01-10';
const check = (
  medicine: string,
  species: Species,
  product: Product,
  on: string,
  labelDays?: Partial<Record<Product, number>>,
) =>
  evaluateTreatment(species, { medicine, administeredOn: GIVEN, labelDays }, on).find(
    (result) => result.product === product,
  )!;

describe('evaluateTreatment', () => {
  it('turns safe on the day the withdrawal period ends, not before', () => {
    expect(check('Amoxicillin', 'Cattle', 'Milk', '2026-01-12').status).toBe('withdrawal');
    expect(check('Amoxicillin', 'Cattle', 'Milk', '2026-01-13')).toMatchObject({ status: 'safe', safeFrom: '2026-01-13' });
    expect(check('Amoxicillin', 'Cattle', 'Meat', '2026-01-13').status).toBe('withdrawal');
  });

  it('never clears a banned medicine, even with label days or for a species that is not listed', () => {
    expect(check('clenbuterol ', 'Cattle', 'Meat', '2036-01-01', { Meat: 1 }).status).toBe('banned');
    expect(check('Clenbuterol', 'Goat', 'Milk', '2036-01-01').status).toBe('banned');
    expect(check('Progesterone', 'Cattle', 'Milk', '2036-01-01').status).toBe('banned');
    expect(isBanned('Amoxicillin')).toBe(false);
  });

  it('never calls a product safe without a known period', () => {
    expect(check('Unlisted drug', 'Cattle', 'Meat', '2036-01-01').status).toBe('unknown');
    expect(check('Gentamicin', 'Cattle', 'Milk', '2036-01-01').status).toBe('unknown');
    expect(check('constructor', 'Cattle', 'Meat', '2036-01-01').status).toBe('unknown');
  });

  it('uses the label when there is no rule, and the longer of the two when there is', () => {
    expect(check('Unlisted drug', 'Cattle', 'Meat', '2026-01-20', { Meat: 10 }).status).toBe('safe');
    expect(check('Amoxicillin', 'Cattle', 'Milk', '2026-01-13', { Milk: 1 }).withdrawalDays).toBe(3);
    expect(check('Amoxicillin', 'Cattle', 'Milk', '2026-01-13', { Milk: 9 }).withdrawalDays).toBe(9);
  });

  it('applies the longest bird rule to poultry and cattle rules to buffalo', () => {
    expect(check('Oxytetracycline', 'Poultry', 'Meat', GIVEN).withdrawalDays).toBe(14);
    expect(check('Neomycin', 'Poultry', 'Meat', GIVEN).withdrawalDays).toBe(30);
    expect(check('Amoxicillin', 'Buffalo', 'Meat', GIVEN).withdrawalDays).toBe(21);
  });
});

describe('evaluateAnimal', () => {
  it('reports the worst treatment for each product', () => {
    const result = evaluateAnimal(
      'Cattle',
      [
        { medicine: 'Amoxicillin', administeredOn: '2026-01-10' },
        { medicine: 'Ivermectin', administeredOn: '2026-01-05' },
        { medicine: 'Levamisole', administeredOn: '2025-01-01' },
      ],
      '2026-01-20',
    );
    expect(result.status).toBe('not-safe');
    expect(result.products).toMatchObject([
      { product: 'Meat', status: 'withdrawal', safeFrom: '2026-02-02', medicine: 'Ivermectin' },
      { product: 'Milk', status: 'unknown', medicine: 'Levamisole' },
    ]);
  });

  it('is safe with no treatments', () => {
    expect(evaluateAnimal('Pig', [], GIVEN)).toMatchObject({ status: 'safe', products: [{ product: 'Meat' }] });
  });
});

describe('dates', () => {
  it('uses the date in India', () => {
    expect(today(new Date('2026-01-10T18:29:00Z'))).toBe('2026-01-10');
    expect(today(new Date('2026-01-10T18:31:00Z'))).toBe('2026-01-11');
  });

  it('handles month ends, leap days and impossible dates', () => {
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01');
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(formatAge('2025-01-31', '2026-01-30')).toBe('11 months');
    expect(formatAge('2020-06-01', '2026-06-01')).toBe('6 years');
  });
});

describe('passport codes', () => {
  it('reads links and typed codes, and rejects anything else', () => {
    const code = newPassportCode();
    expect(parsePassportCode(`https://example.com/passport/${code}?x=1`)).toBe(code);
    expect(parsePassportCode(` ${code.slice(0, 4).toLowerCase()} ${code.slice(4)} `)).toBe(code);
    expect(parsePassportCode('https://example.com/')).toBeNull();
    expect(parsePassportCode('CT001')).toBeNull();
  });
});

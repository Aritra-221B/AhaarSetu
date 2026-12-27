import { withdrawal_rules } from '@/data/withdrawal_rules';
import { addDays, formatDate, type IsoDate } from '@/lib/dates';

export const SPECIES = ['Cattle', 'Buffalo', 'Goat', 'Sheep', 'Pig', 'Poultry'] as const;
export type Species = (typeof SPECIES)[number];
export type Product = 'Meat' | 'Milk' | 'Eggs';

/** `unknown` means there is no rule, so the product must never be shown as safe. */
export type ProductStatus = 'safe' | 'unknown' | 'withdrawal' | 'banned';
export type AnimalStatus = 'safe' | 'warning' | 'not-safe';

export interface TreatmentInput {
  medicine: string;
  administeredOn: IsoDate;
  /** Withdrawal days from the label or vet. */
  labelDays?: Partial<Record<Product, number | null>>;
}

export interface ProductResult {
  product: Product;
  status: ProductStatus;
  /** First day the product may be used. Only set when a withdrawal period is known. */
  safeFrom: IsoDate | null;
  withdrawalDays: number | null;
  medicine: string | null;
}

export const PRODUCTS_BY_SPECIES: Record<Species, readonly Product[]> = {
  Cattle: ['Meat', 'Milk'],
  Buffalo: ['Meat', 'Milk'],
  Goat: ['Meat', 'Milk'],
  Sheep: ['Meat', 'Milk'],
  Pig: ['Meat'],
  Poultry: ['Meat', 'Eggs'],
};

// "Poultry" may be any bird, so the longest period among them applies.
const RULE_SPECIES: Record<Species, readonly string[]> = {
  Cattle: ['cattle'],
  Buffalo: ['cattle'],
  Goat: ['goat'],
  Sheep: ['sheep'],
  Pig: ['pig'],
  Poultry: ['poultry', 'chicken', 'turkey', 'duck'],
};
const RULE_PRODUCT: Record<Product, string> = { Meat: 'muscle', Milk: 'milk', Eggs: 'eggs' };
const SEVERITY: Record<ProductStatus, number> = { safe: 0, unknown: 1, withdrawal: 2, banned: 3 };

export const MEDICINES = Object.keys(withdrawal_rules).sort();

/** The rule table's spelling of a medicine, or the trimmed input if it isn't listed. */
export function canonicalMedicine(name: string): string {
  const trimmed = name.trim();
  return MEDICINES.find((medicine) => medicine.toLowerCase() === trimmed.toLowerCase()) ?? trimmed;
}

const rulesFor = (medicine: string): Record<string, number> | null => {
  const name = canonicalMedicine(medicine);
  return Object.hasOwn(withdrawal_rules, name) ? withdrawal_rules[name] : null;
};

/** In the rule table, zero days means banned. A medicine with only zeros is banned for every species. */
export function isBanned(medicine: string): boolean {
  const rules = rulesFor(medicine);
  return !!rules && Object.values(rules).every((days) => days === 0);
}

function ruleDays(medicine: string, species: Species, product: Product): number | null {
  const rules = rulesFor(medicine);
  if (!rules) return null;
  const days = RULE_SPECIES[species]
    .map((name) => rules[`${name}_${RULE_PRODUCT[product]}`] as number | undefined)
    .filter((value) => value !== undefined);
  if (days.length === 0) return null;
  return days.includes(0) ? 0 : Math.max(...days);
}

export function evaluateTreatment(species: Species, treatment: TreatmentInput, on: IsoDate): ProductResult[] {
  const { medicine, administeredOn, labelDays } = treatment;
  return PRODUCTS_BY_SPECIES[species].map((product) => {
    const rule = ruleDays(medicine, species, product);
    if (isBanned(medicine) || rule === 0) {
      return { product, status: 'banned', safeFrom: null, withdrawalDays: null, medicine };
    }
    const known = [rule, labelDays?.[product]].filter((days): days is number => typeof days === 'number');
    if (known.length === 0) return { product, status: 'unknown', safeFrom: null, withdrawalDays: null, medicine };

    const withdrawalDays = Math.max(...known);
    const safeFrom = addDays(administeredOn, withdrawalDays);
    return { product, status: on >= safeFrom ? 'safe' : 'withdrawal', safeFrom, withdrawalDays, medicine };
  });
}

/** The worst result per product across all of an animal's treatments. */
export function evaluateAnimal(
  species: Species,
  treatments: TreatmentInput[],
  on: IsoDate,
): { status: AnimalStatus; products: ProductResult[] } {
  const all = treatments.flatMap((treatment) => evaluateTreatment(species, treatment, on));
  const products = PRODUCTS_BY_SPECIES[species].map((product) =>
    all
      .filter((result) => result.product === product)
      .reduce<ProductResult>(
        (worst, result) => {
          const difference = SEVERITY[result.status] - SEVERITY[worst.status];
          const isLater = (result.safeFrom ?? '') > (worst.safeFrom ?? '');
          return difference > 0 || (difference === 0 && isLater) ? result : worst;
        },
        { product, status: 'safe', safeFrom: null, withdrawalDays: null, medicine: null },
      ),
  );
  return { status: overallStatus(products), products };
}

export function overallStatus(products: ProductResult[]): AnimalStatus {
  if (products.some(({ status }) => status === 'banned' || status === 'withdrawal')) return 'not-safe';
  return products.some(({ status }) => status === 'unknown') ? 'warning' : 'safe';
}

export function describeResult({ status, safeFrom, medicine }: ProductResult): string {
  if (status === 'banned') return `Not safe: ${medicine} is banned in food animals.`;
  if (status === 'withdrawal') return `Not safe until ${formatDate(safeFrom!)} (${medicine}).`;
  if (status === 'unknown') return `No withdrawal period is known for ${medicine}. Ask a vet before use.`;
  return safeFrom ? `Safe since ${formatDate(safeFrom)}.` : 'Safe: no treatments on record.';
}

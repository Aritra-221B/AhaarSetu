export const ROLES = ['FARMER', 'VETERINARIAN', 'AUTHORITY'] as const;
export type UserRole = (typeof ROLES)[number];

export const SELF_SIGNUP_ROLES = ['FARMER', 'VETERINARIAN'] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  FARMER: 'Farmer',
  VETERINARIAN: 'Veterinarian',
  AUTHORITY: 'Authority',
};

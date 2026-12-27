import { Prisma } from '../generated/prisma/client';

export type Zone = 'near' | 'standard' | 'extended';

export interface FeeRules {
  nearKm: number;
  standardKm: number;
  extendedKm: number;
  extendedEnabled: boolean;
  feeNear: string;
  feeStandard: string;
  feeExtended: string;
}

/** The farthest the store delivers right now. */
export const maxDistanceKm = (rules: FeeRules): number =>
  rules.extendedEnabled ? rules.extendedKm : rules.standardKm;

/** The zone and fee for a distance, or null when the address is too far. Each limit includes its own distance. */
export function priceDelivery(
  distanceKm: number,
  rules: FeeRules,
): { zone: Zone; fee: Prisma.Decimal } | null {
  if (distanceKm <= rules.nearKm) {
    return { zone: 'near', fee: new Prisma.Decimal(rules.feeNear) };
  }
  if (distanceKm <= rules.standardKm) {
    return { zone: 'standard', fee: new Prisma.Decimal(rules.feeStandard) };
  }
  if (rules.extendedEnabled && distanceKm <= rules.extendedKm) {
    return { zone: 'extended', fee: new Prisma.Decimal(rules.feeExtended) };
  }
  return null;
}

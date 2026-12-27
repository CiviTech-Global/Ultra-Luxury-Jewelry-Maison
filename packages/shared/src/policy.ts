/**
 * Commercial terms. These are drafts written for the build, not decisions the business has made.
 * Confirm every line before taking real orders: the site prints them word for word. See docs/before-selling.md.
 */
export const policy = {
  storeName: 'ÉLÉVÉ',
  currency: 'EUR',
  /** Prices include VAT. The share of it depends on where the parcel goes; null means tax and duty are settled on arrival. */
  vat: { FR: 0.2, BE: 0.21, DE: 0.19, ES: 0.21, IT: 0.22, NL: 0.21, AT: 0.2, GB: null, CH: null, US: null, AE: null },
  shipsTo: ['FR', 'BE', 'DE', 'ES', 'IT', 'NL', 'AT', 'GB', 'CH', 'US', 'AE'],
  delivery: [
    { id: 'insured', name: 'Insured courier', detail: 'Signed for in person, 3 to 5 working days', price: 0 },
    { id: 'priority', name: 'Priority courier', detail: 'Signed for in person, by noon the next working day', price: 6000 },
  ],
  /** Counted from the day an order is marked delivered. */
  returnsDays: 30,
  /** How long pieces are held while a bank transfer arrives. */
  transferDays: 5,
  warrantyYears: 2,
  maxPerLine: 3,
  giftMessage: 240,
  /** Reference pictures with a commission. */
  files: { max: 4, bytes: 5 * 1024 * 1024 },
} as const;
export type DeliveryId = (typeof policy.delivery)[number]['id'];
export type Country = (typeof policy.shipsTo)[number];

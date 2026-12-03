/** Subscription prices in cents, separate from agency/client video prices. */
export const LAUNCH_MONTHS = 3;
export const MONTHLY_LAUNCH = 3990;
export const MONTHLY_REGULAR = 4990;
export const ANNUAL_MONTHLY = 3990;
export const ANNUAL_TOTAL = ANNUAL_MONTHLY * 12;
export function monthlySubscriptionPrice(billingMonth: number) {
  return billingMonth >= 1 && billingMonth <= LAUNCH_MONTHS ? MONTHLY_LAUNCH : MONTHLY_REGULAR;
}
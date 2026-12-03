import { OFFER_CODE } from '../site';
import { adminFetch } from './admin';

export class WelcomeNotEligible extends Error {}

/** The welcome offer is for a first order only. */
export async function assertWelcomeEligible(customerId: string) {
  const data = await adminFetch<{ customer: { numberOfOrders: string } | null }>(
    'query WelcomeEligibility($id: ID!) { customer(id: $id) { numberOfOrders } }', { id: customerId },
  );
  if (!data.customer) throw new Error('Customer unavailable');
  if (Number(data.customer.numberOfOrders) !== 0) throw new WelcomeNotEligible();
}

/** One shared code (owner, 3 Dec 2026), given only to customers who have not ordered yet. */
export async function getWelcomeCode(customerId: string) {
  await assertWelcomeEligible(customerId);
  return OFFER_CODE;
}

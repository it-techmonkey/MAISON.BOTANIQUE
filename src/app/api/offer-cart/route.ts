import { assertWelcomeEligible } from '@/lib/shopify/welcome-offer';
import { cookies } from 'next/headers';
import { OFFER_COOKIE, openOfferSession } from '@/lib/offer-session';
import { readEnquiryBody } from '@/lib/enquiry-limit';
import { OFFER_CODE } from '@/lib/site';
import { fetchCart, updateCartDiscountCodesAndBuyer } from '@/lib/shopify/cart';

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return Response.json({ error: 'forbidden' }, { status: 403 });
  let body: { cartId?: unknown; code?: unknown; locale?: unknown; enabled?: unknown; codes?: unknown };
  try { body = JSON.parse(await readEnquiryBody(request, 2000)); } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  // Shopify cart IDs (including their secret key) are opaque GraphQL values.
  if (typeof body.cartId !== 'string' || body.cartId.length > 500 || !/^gid:\/\/shopify\/Cart\/[^\s#]+$/.test(body.cartId)) {
    return Response.json({ error: 'invalid' }, { status: 422 });
  }
  const cookie = (await cookies()).get(OFFER_COOKIE)?.value;
  const session = cookie ? openOfferSession(cookie) : null;
  // Only the current code is applied: a session or browser still holding an older one gets nothing.
  const code = session?.code === OFFER_CODE || body.code === OFFER_CODE ? OFFER_CODE : '';
  if (!code) return Response.json({ applied: false });
  const locale = body.locale === 'ar' ? 'ar' : 'en';
  try {
    // The browser sends the codes its cart already holds, so the cart need not be read first (one round trip fewer).
    // Without them the cart is read, as before.
    let held: string[];
    if (Array.isArray(body.codes) && body.codes.length <= 10 && body.codes.every((item) => typeof item === 'string' && item.length <= 60)) {
      held = body.codes as string[];
    } else {
      const existing = await fetchCart(body.cartId, locale);
      if (!existing) return Response.json({ error: 'expired' }, { status: 422 });
      held = existing.discountCodes.map((item) => item.code);
    }
    const same = (value: string) => value.toUpperCase() === code.toUpperCase();
    if (body.enabled === false) {
      const cart = await updateCartDiscountCodesAndBuyer(body.cartId, held.filter((item) => !same(item)), null, locale);
      return Response.json({ applied: false, cart }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (session?.customerId) await assertWelcomeEligible(session.customerId);
    const contact = session ? { ...(session.email ? { email: session.email } : {}), ...(session.phone ? { phone: session.phone } : {}) } : null;
    // The buyer's details and the code go to Shopify in one request.
    const cart = await updateCartDiscountCodesAndBuyer(body.cartId, [...new Set([...held, code])], contact, locale);
    const applied = cart.discountCodes.some((item) => same(item.code) && item.applicable);
    if (!applied) return Response.json({ error: 'offer_unavailable' }, { status: 422 });
    return Response.json({ applied, cart }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'offer_unavailable' }, { status: 502 });
  }
}

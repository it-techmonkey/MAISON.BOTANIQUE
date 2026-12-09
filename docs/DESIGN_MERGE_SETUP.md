> Current context: read [current status](CURRENT_STATUS.md) and [catalogue ownership](DATA_FLOW.md). Setup instructions are not evidence of live configuration; catalogue seed commands require separate approval.

# Design merge: deployment settings to verify

These are setup instructions, not evidence that live settings were changed.

## Preview and production

Use the `design-merge` review branch and a pull request. Production `main` must not be merged without the owner's approval. The laptop's old `.vercel` link must not be used to deploy.

Use Node 22.18 or newer. Run `npm ci`, `npm test`, `npm run typecheck`, `npm run build`. The build runs the price validator automatically. With no Storefront credentials it validates the approved price ledger and explicitly reports that live Shopify was not checked.

## Vercel environment

- `NEXT_PUBLIC_WHATSAPP_NUMBER`: preserve the existing customer-facing number from the working WhatsApp link. The ignored local preview environment migrates the old `VITE_WHATSAPP_NUMBER`; do not commit the environment file.
- Existing Storefront and forms credentials remain necessary for live commerce.
- `OFFER_SESSION_SECRET`: independent random secret of at least 32 characters; encrypts an HttpOnly, SameSite=Lax cookie carrying the contact to checkout. Production uses Secure cookies. Cookie retention is 30 days; the coupon itself has no expiry.

Without the session secret the server cannot retain contact details for checkout; the code can still be applied from the browser's saved offer code.

## Shopify discount settings

Owner approval is required before changing live Shopify settings or making test customer/discount records.

The welcome offer is one shared code, `MAISONGIFT`, for a free box of Ferrero Rocher Moments with a first order (section 17 of SHOPIFY_SETUP.md; it replaced the AED 10 code `MAISON10` on 7 December 2026). The website gives it only to customers who have not ordered, but Shopify checkout is the authority: restrict the discount there too.

Money bouquet cash value must be collected separately from the online arrangement fee. Only that fee is discountable. Do not publish a cash-value product that would receive a percentage discount on the cash principal.

## Delivery

Delivery is free in Dubai and AED 65 elsewhere in the UAE, for orders of AED 250 or more (owner, 9 December 2026; it was AED 35 with no minimum, earlier AED 35 / AED 65, and JVC's special free delivery was removed on 4 November 2026). The website says so, and Shopify checkout shipping must charge the same. Verify that a Dubai address (for example Marina) shows free delivery and another emirate AED 65 (and no rate under AED 250) before release, and that no other free-shipping rate or automatic discount exists.

Approved picker rules: 9am–noon, noon–3pm, 3–6pm, 6–9pm; one-hour lead (revised 23 October 2026); daily; up to 60 days ahead. Same-day delivery is offered across the whole UAE; only the fee differs (AED 35 Dubai, AED 65 elsewhere).

## Enquiry firewall

The route has a bounded, salted-IP limiter allowing five attempts per ten minutes per server instance and a streamed 16 KB body limit. Serverless instances do not share memory.

In the correct techmonkeys Vercel project, prepare a WAF rate-limit rule for POST `/api/enquiry`, keyed on the platform's trusted client IP, five requests per 600 seconds, with a 429 response. Verify available plan support and cost before activation; do not purchase a plan or service without approval. Test across concurrent instances. The route limiter is a backstop, not a claim of a distributed limit.

## GitHub protection

For `it-techmonkey/MAISON.BOTANIQUE`, prepare a main-branch rule requiring a pull request, blocking force pushes and deletion, including administrators. Avoid requiring someone other than the owner to approve unless the team wants that restriction. Add required build checks only after their exact check names exist and are passing. Confirm the rule can be enforced on this repository's plan before claiming success.

## Webhooks

After owner approval, register existing endpoints on the new project:

- Product create/update/delete → `/api/revalidate`.
- Order create/paid/cancelled and refund events → `/api/webhooks/orders`, limited to topics the existing handler supports.
- Configure `SHOPIFY_WEBHOOK_SECRET` consistently; inspect current handler topic handling and HMAC validation before registering.

Do not register duplicate subscriptions or point Shopify to a protected preview URL. Verify delivery with signed test payloads and confirm no customer details appear in logs.

## Public business markup

Owner requested no public street address. LocalBusiness markup therefore includes only approved name, URL and served country. No invented address, reviews or ratings. Omitting an address may limit eligibility for Google's LocalBusiness features.

## API references

- [Shopify basic discount input](https://shopify.dev/docs/api/admin-graphql/latest/input-objects/DiscountCodeBasicInput)
- [Shopify customer order count](https://shopify.dev/docs/api/admin-graphql/latest/objects/Customer)
- [Cart discount codes](https://shopify.dev/docs/api/storefront/latest/mutations/cartDiscountCodesUpdate)
- [Cart buyer identity](https://shopify.dev/docs/api/storefront/latest/mutations/cartBuyerIdentityUpdate)

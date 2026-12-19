# Current project status

19 October 2026, Dubai time. Cleanup baseline: GitHub `main` at `8ae247f`.
PR #2 merged R1–R16; PR #3 subsequently changed hero spacing and made occasions collection filters.
This cleanup preserves that newer application baseline.

## Code and records

- Next.js + Shopify is current. Earlier Vite/Sites projects are archived locally.
- Recorded catalogue: 318 products and 822 variants. These describe the snapshot, not an independently
  verified current live inventory. Shopify owns live data; export files are not automatically refreshed mirrors.
- Website curation includes Gifts for her and Most loved. Occasion URLs redirect to collection filters.
- `catalog/image-pipeline/` is the maintained tooling source. Ignored links connect media, references and keys.
- Type checking now generates Next.js route helpers automatically, including in fresh clones and CI.
- Cleanup branch: `cleanup/workspace-organization`. Neither local nor remote main is changed by cleanup.
  Local main remains stale; branch from fresh `origin/main`.

## Governing owner decisions

- Signature / Grand / Luxe; only flowers multiply; one Signature photo per product.
- No product counts in customer UI. Paper/ivory backgrounds; Cormorant Garamond italic for card previews.
- Preserve the current three-product scroll hero, arrows, approved headline and four promises.
- Welcome offer (owner, 7 December 2026; it replaced AED 10 off, 3 December): a free box of Ferrero Rocher Moments with a first order,
  one shared code `MAISONGIFT` (`src/lib/site.ts`), given only to customers who have not ordered. The old code `MAISON10` no longer works.
  The box is also sold as an add-on for AED 25 from the bag (`src/lib/addon-products.ts`; a Shopify product tagged `addon`, off the shop,
  search and sitemap). Struck prices still carry a calculated "NN% off" tag and the desktop side tab reads "Free Ferrero + up to 65% off".
  Bag behaviour (9 December 2026): with the code and the "Use my welcome offer" box ticked the free Ferrero is added to the bag
  automatically (once the bag has a flower or gift); taking it out unticks the box (remembered for the visit) and it is not put back;
  ticking again adds it. The code only works with a flower or gift AND the box in the bag, so it is applied only then. The box is
  an add-on and is never ordered alone: it leaves the bag with the last flower or gift, and a bag with only the box does not check out.
  More than one box (9 December 2026): Shopify splits the gift into a free line and a paid line, so the bag shows ONE gift row with the
  total quantity (the first box free, the rest AED 25 each); + and - act on the paid line, and - on the last box removes it and unticks
  the box. The welcome code is re-applied only when the cart, the code or "gift in the bag" changes, never because Shopify gave the
  lines new ids (that loop left the bag stuck on "Updating your bag").
  The same applies to a flower: with the welcome code on, Shopify also splits a flower of quantity 2 into two lines (the one that
  "buys" the free gift, and the rest), so the bag groups lines of the same item (same size, personalisation and note) into one row.
  + and - act on one line, Remove and a gift note act on all of them.
  Speed (9 December 2026): fewer sequential Shopify calls. The welcome code and buyer details go in one request, the delivery
  attributes and note in one, a click on Checkout skips calls that change nothing and reuses the cart's checkout link, and rapid
  taps on + / - are combined into one update.
- Year End Sale: up to 65% off selected flowers and gifts, with three of the six 51-rose bouquets in the home hero.
  The campaign runs until 31 December, Dubai time (`src/lib/year-end-sale.ts`). The welcome offer runs as usual.
- Meta click ID (19 December 2026): the cart carries Meta's `_fbc`, `_fbp` and `_fbclid` as hidden attributes, and the checkout link carries `fbclid`,
  whatever the cookie consent says (owner decision), because checkout is on another domain and Meta counted none of the recent sales. They are only
  stored on the order; nothing is sent to Meta from this. Purchase still comes from Shopify's Facebook & Instagram channel; if Meta still misses
  sales, the next step is a server-side Purchase from the paid-order webhook (needs matching event IDs to avoid counting twice).
- Diwali, the toran products and the hamper builder were removed on 1 December 2026; old links redirect.
- Prices end in 9 (5 where they already did), 7 December 2026; marigold pieces rose AED 30 too. The Halloween pieces and the Alam flag boxes are hidden once their delivery window ends (Shopify Draft, redirect to `/shop`); `/flag-day` redirects to the sale page.
- Prices show the new UAE Dirham sign instead of the letters AED (PR #6).
- Product names and URLs changed on 20 October 2026: every product has a brand-style name ("Eloise — Pink & White Rose Bouquet"), an
  Arabic name and a matching handle (`catalog/shopify-export/product-renames.json`). Old `/shop/<handle>` URLs redirect (next.config.ts).
  The data and images are renamed in the repository, and `npm run shopify:names-prices -- --apply` was run on 20 October 2026 (318 products,
  813 compare-at prices; live check passes). Re-run it only after changing `product-renames.json` or the ledger. Image alt text on Shopify
  still quotes the old names.
- Same-day delivery wording is as on main on 20 October 2026 (UAE-wide). JVC free delivery was decided on 23 October and removed on 4 November 2026 (owner): no area is free.
  free in Dubai, AED 65 elsewhere in the UAE, no minimum order anywhere (owner, 9 December 2026; it was AED 35, and for a few hours a minimum of AED 499, then AED 250, both dropped; all prices also rose AED 10 except the Ferrero add-on; the Shopify shipping rates must match, see docs/SHOPIFY_SETUP.md section 18). Four daily delivery windows,
  one-hour lead (shortened from three hours on 23 October 2026), 60-day horizon.
- Keep real gift brands and seasonal products. Do not publish competitor florist material.
- Money bouquet cash principal is separate; only the arrangement fee is paid/discounted online.
- Preserve working WhatsApp configuration; the street address is public (owner decision, 10 Nov 2026) on the contact page and in the Organization markup only; not in the footer.

## Pending or not independently verified

1. Final Maison prices and the historical 52-product interim-price discrepancy. Ledger parity is not
   commercial approval or independent live-store verification.
2. Five unpublished product briefs: contents, prices, approved images and cash-handling details.
3. Shopify shipping, first-order discount enforcement, real checkout/payment, translations and webhook setup.
4. Production credentials, distributed enquiry limits, deployment behavior and the real WhatsApp number.
5. Native Arabic review and remaining image/content approvals.
6. Repository visibility and administrator-enforced main protection. CI does not itself protect main.
7. Bikanervala proposal reconciliation with current main; its unfinished work remains isolated locally.
8. Off-device backup. The verified sensitive recovery snapshot is local only.

See [live setup gates](DESIGN_MERGE_SETUP.md), [workspace locations](WORKSPACE.md),
and [historical reports](archive/README.md). Earlier reports describe their recorded stage, not current status.

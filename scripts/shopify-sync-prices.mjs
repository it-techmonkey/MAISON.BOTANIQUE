#!/usr/bin/env node
/**
 * Makes the LIVE Shopify selling and struck-through ("compare at") prices equal the price ledger,
 * catalog/shopify-export/variant-prices.csv, and changes nothing else. Variants are matched by SKU; a variant
 * that is in neither the ledger nor the seasonal file (the Ferrero add-on, hamper parts) is never touched, nor is an archived product.
 *
 *   npm run shopify:prices                 # dry run: reads Shopify, writes nothing
 *   npm run shopify:prices -- --apply      # updates the variants that differ
 *   npm run shopify:prices -- --apply --limit 3   # first three products only
 *
 * Safe to run again: variants that already match are skipped. The build's scripts/check_prices.py compares the live
 * prices with the same ledger, so run this with --apply and merge the matching change together.
 * Uses the seed app's Admin credentials (scripts/lib/admin-auth.mjs; write_products).
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOPIFY_API_VERSION as apiVersion } from '../src/lib/shopify/config.ts';
import { domain, getAdminAccessToken } from './lib/admin-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEDGER = path.join(ROOT, 'catalog', 'shopify-export', 'variant-prices.csv');
const argv = process.argv.slice(2);
const APPLY = argv.includes('--apply');
const limitIndex = argv.indexOf('--limit');
const LIMIT = limitIndex >= 0 ? Number(argv[limitIndex + 1]) : Infinity;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const token = await getAdminAccessToken();
async function admin(query, variables = {}, attempt = 0) {
  const response = await fetch(`https://${domain}/admin/api/${apiVersion}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
    body: JSON.stringify({ query, variables }),
  });
  if ((response.status === 429 || response.status >= 500) && attempt < 6) { await sleep(1000 * 2 ** attempt); return admin(query, variables, attempt + 1); }
  if (!response.ok) throw new Error(`Admin API ${response.status}: ${await response.text()}`);
  const json = await response.json();
  if (json.errors?.some((error) => error.extensions?.code === 'THROTTLED') && attempt < 6) { await sleep(2000 * 2 ** attempt); return admin(query, variables, attempt + 1); }
  if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join('; '));
  return json.data;
}

// Minimal CSV reader: option names can be quoted and contain commas.
function parseCsvLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i += 1; } else if (char === '"') quoted = false; else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { cells.push(cell); cell = ''; } else cell += char;
  }
  cells.push(cell);
  return cells;
}
const [header, ...lines] = (await readFile(LEDGER, 'utf8')).trim().split(/\r?\n/);
const columns = parseCsvLine(header);
const ledger = new Map(lines.map((line) => {
  const cells = parseCsvLine(line);
  const row = Object.fromEntries(columns.map((name, index) => [name, cells[index]]));
  const price = Number(row.price);
  const compareAt = Number(row.compare_at_price);
  if (!row.sku || !Number.isFinite(price) || !Number.isFinite(compareAt)) throw new Error(`Bad ledger row: ${line}`);
  return [row.sku, { price, compareAt }];
}));
// The seasonal pieces keep their own prices in src/data/seasonal-products.json (check_prices.py compares them the same way).
const seasonal = JSON.parse(await readFile(path.join(ROOT, 'src', 'data', 'seasonal-products.json'), 'utf8'));
for (const product of seasonal.products) {
  for (const size of product.sizes) {
    if (!size.sku || ledger.has(size.sku)) continue;
    ledger.set(size.sku, { price: Number(size.price), compareAt: Number(size.compareAtPrice) });
  }
}

const changes = new Map(); // product id -> { handle, variants: [{ id, sku, price, compareAtPrice, from }] }
const seen = new Set();
let after = null;
do {
  const data = await admin(`#graphql
    query Prices($after: String) { products(first: 100, after: $after, query: "-status:archived") {
      pageInfo { hasNextPage endCursor }
      nodes { id handle variants(first: 100) { nodes { id sku price compareAtPrice } } }
    } }`, { after });
  for (const product of data.products.nodes) {
    for (const variant of product.variants.nodes) {
      const want = ledger.get(variant.sku);
      if (!want) continue;
      seen.add(variant.sku);
      const price = Number(variant.price);
      const compareAt = variant.compareAtPrice == null ? null : Number(variant.compareAtPrice);
      if (price === want.price && compareAt === want.compareAt) continue;
      if (!changes.has(product.id)) changes.set(product.id, { handle: product.handle, variants: [] });
      changes.get(product.id).variants.push({ id: variant.id, sku: variant.sku, price: want.price.toFixed(2), compareAtPrice: want.compareAt.toFixed(2), from: `${price} / ${compareAt}` });
    }
  }
  after = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
} while (after);

const missing = [...ledger.keys()].filter((sku) => !seen.has(sku));
const total = [...changes.values()].reduce((sum, product) => sum + product.variants.length, 0);
console.log(`Ledger: ${ledger.size} variants. Found in Shopify: ${seen.size}. To change: ${total} variants in ${changes.size} products. Not found in Shopify: ${missing.length}.`);
for (const [, product] of [...changes].slice(0, 3)) for (const variant of product.variants.slice(0, 2)) console.log(`  ${product.handle} ${variant.sku}: ${variant.from} -> ${variant.price} / ${variant.compareAtPrice}`);
if (missing.length) console.log(`  missing, e.g. ${missing.slice(0, 5).join(', ')}`);
if (!APPLY) { console.log('\nDry run: nothing written. Add --apply to update Shopify.'); process.exit(0); }

let done = 0;
for (const [productId, product] of [...changes].slice(0, LIMIT)) {
  const result = await admin(`#graphql
    mutation Update($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
      productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } }
    }`, { productId, variants: product.variants.map(({ id, price, compareAtPrice }) => ({ id, price, compareAtPrice })) });
  const errors = result.productVariantsBulkUpdate.userErrors;
  if (errors.length) throw new Error(`${product.handle}: ${errors.map((error) => error.message).join('; ')}`);
  done += product.variants.length;
  if (done % 100 < product.variants.length) console.log(`  updated ${done} variants...`);
  await sleep(150);
}
console.log(`\nUpdated ${done} variants.`);

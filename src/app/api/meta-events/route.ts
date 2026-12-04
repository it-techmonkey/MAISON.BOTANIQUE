import { after } from 'next/server';
import { metaServerEvent } from '@/lib/analytics/meta-capi';
import { readEnquiryBody } from '@/lib/enquiry-limit';

// Forwards pixel events to Meta's Conversions API (see src/lib/analytics/meta-pixel.ts).
// The browser calls this only when Shopify's privacy settings allow marketing.
// Without META_CAPI_ACCESS_TOKEN nothing is sent.

const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '';
const GRAPH_URL = 'https://graph.facebook.com/v27.0';

const empty = (status = 204) => new Response(null, { status });

export async function POST(request: Request) {
  const token = process.env.META_CAPI_ACCESS_TOKEN;
  if (!PIXEL_ID || !token) return empty();
  const { origin } = new URL(request.url);
  if (request.headers.get('origin') !== origin) return empty(403);

  let body: unknown;
  try { body = JSON.parse(await readEnquiryBody(request, 8_000)); } catch { return empty(400); }
  const event = metaServerEvent(body, {
    origin,
    ip: request.headers.get(process.env.VERCEL ? 'x-vercel-forwarded-for' : 'x-forwarded-for') ?? '',
    userAgent: request.headers.get('user-agent') ?? '',
  });
  if (!event) return empty(422);

  after(async () => {
    try {
      const response = await fetch(`${GRAPH_URL}/${PIXEL_ID}/events`, {
        method: 'POST',
        // In the body, so the token never appears in a logged URL.
        body: new URLSearchParams({ data: JSON.stringify([event]), access_token: token }),
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null) as { error?: { message?: string } } | null;
        console.error('[meta-capi]', event.event_name, response.status, detail?.error?.message ?? '');
      }
    } catch {
      console.error('[meta-capi]', event.event_name, 'request failed');
    }
  });
  return empty();
}

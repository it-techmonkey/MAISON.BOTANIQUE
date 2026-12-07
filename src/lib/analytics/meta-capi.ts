// Builds the Conversions API copy of a browser pixel event. Only the events the
// storefront sends and the fields listed here are forwarded, and never a name,
// email, phone number or gift note.

import { isIP } from 'node:net';

const EVENTS = new Set(['PageView', 'ViewContent', 'AddToCart', 'ProceedToCheckout', 'Lead', 'Contact']);
const MAX_AGE_SECONDS = 3600;

type Input = Record<string, unknown>;

const record = (value: unknown): Input => value && typeof value === 'object' && !Array.isArray(value) ? value as Input : {};
const text = (value: unknown, pattern: RegExp) => typeof value === 'string' && pattern.test(value) ? value : undefined;
const amount = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;

function customData(value: unknown) {
  const params = record(value);
  const ids = Array.isArray(params.content_ids) ? params.content_ids.filter((id) => text(id, /^\d{1,20}$/)).slice(0, 50) : undefined;
  return {
    content_ids: ids,
    content_type: text(params.content_type, /^product$/),
    content_name: text(params.content_name, /^.{1,200}$/),
    value: amount(params.value),
    currency: text(params.currency, /^[A-Z]{3}$/),
    num_items: amount(params.num_items),
  };
}

/** The event to send to Meta, or null when the request is not one of ours. */
export function metaServerEvent(body: unknown, request: { origin: string; ip: string; userAgent: string }, now = Math.floor(Date.now() / 1000)) {
  const input = record(body);
  const name = typeof input.event === 'string' && EVENTS.has(input.event) ? input.event : null;
  const id = text(input.id, /^[\w-]{8,64}$/);
  let url: URL;
  try { url = new URL(String(input.url)); } catch { return null; }
  if (!name || !id || url.origin !== request.origin || !request.userAgent) return null;
  const time = amount(input.time);
  const ip = request.ip.split(',')[0].trim();
  return {
    event_name: name,
    event_id: id,
    event_time: time && time <= now && now - time < MAX_AGE_SECONDS ? Math.floor(time) : now,
    event_source_url: url.href.slice(0, 2000),
    action_source: 'website',
    user_data: {
      client_user_agent: request.userAgent.slice(0, 500),
      client_ip_address: isIP(ip) ? ip : undefined,
      fbp: text(input.fbp, /^fb\.\d\.\d+\.[\w-]{1,100}$/),
      fbc: text(input.fbc, /^fb\.\d\.\d+\.[\w.-]{1,500}$/),
    },
    custom_data: customData(input.params),
  };
}

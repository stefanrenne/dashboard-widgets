// Tailscale: GET /api/v2/device/<id> with an API access token, or with a token from an OAuth
// client (POST /api/v2/oauth/token, kept until a minute before it expires and renewed on a
// 401), which never expires itself as an access token does. Times are spans ("2d 3h") so
// they need no words in code; a key that expires within a week (or has) and an update that
// is available are marked.

/** Milliseconds as "2d 3h", "3h 5m" or "5m". */
export function span(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

const WEEK = 7 * 86400_000;

/** The bearer token: the API access token, else one for the OAuth client (cached). */
async function bearer(ctx, base, fresh = false) {
  const { key, clientId, clientSecret } = ctx.options;
  if (key) return key;
  if (!clientId || !clientSecret) throw new Error('key, or clientId and clientSecret: an API access token or an OAuth client');
  const cached = ctx.cache?.get('token');
  if (!fresh && cached && cached.until > Date.now()) return cached.token;
  const res = await ctx.fetch(`${base}/api/v2/oauth/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials' }).toString(),
  });
  const body = res.ok ? await res.json() : null;
  if (!body?.access_token) throw new Error(`Tailscale OAuth token answered ${res.ok ? 401 : res.status}`);
  const life = Number(body.expires_in) > 0 ? Number(body.expires_in) * 1000 : 3600_000;
  ctx.cache?.set('token', { token: body.access_token, until: Date.now() + life - 60_000 });
  return body.access_token;
}

export default {
  async fetch(ctx) {
    const { deviceid, key, url } = ctx.options;
    if (!/^[A-Za-z0-9]+$/.test(deviceid)) throw new Error('deviceid: the device ID from the admin console');
    const base = String(url).replace(/\/+$/, '');
    const ask = async (fresh) => ctx.fetch(`${base}/api/v2/device/${deviceid}`, { headers: { accept: 'application/json', authorization: `Bearer ${await bearer(ctx, base, fresh)}` } });
    let res = await ask(false);
    // an OAuth token Tailscale no longer takes (revoked, or the clock was off): one new one
    if (res.status === 401 && !key) res = await ask(true);
    if (!res.ok) throw new Error(`Tailscale device answered ${res.status}`);
    const d = await res.json();
    const now = Date.now();
    const seen = Date.parse(d.lastSeen);
    const lastSeen = d.connectedToControl || !Number.isFinite(seen) || now - seen < 60_000 ? 'now' : span(now - seen);
    const expires = Date.parse(d.expires);
    let expiry = { value: 'never' };
    if (!d.keyExpiryDisabled && Number.isFinite(expires)) {
      expiry = expires <= now ? { value: 'expired', status: 'error' } : { value: span(expires - now), ...(expires - now < WEEK ? { status: 'warn' } : {}) };
    }
    const yesNo = (v) => (v ? 'yes' : 'no');
    // the card says yes or no (as homepage's); a filter compares true or false
    const bool = (v) => (typeof v === 'boolean' ? v : null);
    return {
      attributes: {
        authorized: bool(d.authorized),
        external: bool(d.isExternal),
        update: bool(d.updateAvailable),
        hoursSinceSeen: lastSeen === 'now' ? (Number.isFinite(seen) || d.connectedToControl ? 0 : null) : Math.round((now - seen) / 360000) / 10,
        daysUntilExpiry: d.keyExpiryDisabled || !Number.isFinite(expires) ? null : Math.max(0, Math.round((expires - now) / 8640000) / 10),
      },
      blocks: [
        { key: 'address', label: 'address', value: d.addresses?.[0] ?? null },
        { key: 'last_seen', label: 'last_seen', value: lastSeen },
        { key: 'expires', label: 'expires', ...expiry },
        { key: 'user', label: 'user', value: d.user ?? null },
        { key: 'hostname', label: 'hostname', value: d.hostname ?? null },
        { key: 'name', label: 'name', value: d.name ?? null },
        { key: 'client_version', label: 'client_version', value: d.clientVersion ? String(d.clientVersion).split('-')[0] : null },
        { key: 'os', label: 'os', value: d.os ?? null },
        { key: 'created', label: 'created', value: Number.isFinite(Date.parse(d.created)) ? new Date(d.created).toISOString().slice(0, 10) : null },
        { key: 'authorized', label: 'authorized', value: yesNo(d.authorized), ...(d.authorized === false ? { status: 'warn' } : {}) },
        { key: 'is_external', label: 'is_external', value: yesNo(d.isExternal) },
        { key: 'update_available', label: 'update_available', value: yesNo(d.updateAvailable), ...(d.updateAvailable ? { status: 'warn' } : {}) },
        { key: 'tags', label: 'tags', value: Array.isArray(d.tags) && d.tags.length ? d.tags.join(', ') : null },
      ],
    };
  },
};

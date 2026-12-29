// Contacts: the coming birthdays of your contacts, from iCloud Contacts (type: icloud), any
// CardDAV server (type: carddav) or Google Contacts (type: google, OAuth with a refresh token), with the age they turn when the year is known. The address
// books are found from the account, as a CardDAV client does; client.js draws the list.

const DAY = 86400_000;
const ICLOUD = 'https://contacts.icloud.com';
const CARD_NS = 'xmlns:d="DAV:" xmlns:card="urn:ietf:params:xml:ns:carddav"';
const DISCOVERY = 3600_000; // the contacts are read again after an hour
const COLORS = { icloud: 'pink', carddav: 'pink', google: 'blue' };

/** A day "2026-10-23" in a time zone (UTC when it is not set or not known). */
export function dayIn(date, zone) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: zone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
}
// ---------------------------------------------------------------- vCard (RFC 6350, the common part)

/** Unfolded content lines of an iCalendar text. */
function lines(text) {
  return String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/).filter(Boolean);
}

/** "DTSTART;TZID=Europe/Amsterdam:20261024T090000" -> { name, params, value }. */
function property(line) {
  const colon = line.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  const head = line.slice(0, colon);
  const [name, ...rest] = head.split(';');
  const params = Object.fromEntries(rest.map((p) => p.split('=')).map(([k, v]) => [k.toUpperCase(), v?.replace(/^"|"$/g, '')]));
  return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
}

// ---------------------------------------------------------------- WebDAV

const XML_ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };

/** The text of an element: CDATA as it is, else with the entities decoded. */
export function xmlText(s) {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/.exec(s ?? '');
  if (cdata) return cdata[1];
  return String(s ?? '').replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (_, e) => (e[0] === '#'
    ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
    : XML_ENTITIES[e.toLowerCase()])).trim();
}

/** The content of the first element with this local name, whatever its namespace prefix ('' when empty, null when absent). */
export function xmlElement(xml, name) {
  const m = new RegExp(`<(?:[\\w.-]+:)?${name}(?=[\\s/>])[^>]*?(?:/>|>([\\s\\S]*?)</(?:[\\w.-]+:)?${name}\\s*>)`, 'i').exec(xml ?? '');
  return m ? m[1] ?? '' : null;
}

const xmlResponses = (xml) => [...String(xml).matchAll(/<(?:[\w.-]+:)?response(?=[\s>])[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?response\s*>/gi)].map((m) => m[1]);
const hrefIn = (xml) => { const h = xmlElement(xml, 'href'); return h ? xmlText(h) : null; };

async function dav(ctx, it, url, method, depth, body) {
  const res = await ctx.fetch(url, {
    method,
    headers: {
      authorization: `Basic ${Buffer.from(`${it.username}:${it.password}`).toString('base64')}`,
      depth: String(depth), 'content-type': 'application/xml; charset=utf-8', accept: 'application/xml',
    },
    body,
  });
  if (res.status !== 207 && !res.ok) throw new Error(`${it.name ?? 'CardDAV'} answered ${res.status}`);
  return { xml: await res.text(), url: res.url || String(url) };
}

/**
 * A vCard's BDAY to { month, day, year }; year null when it is not known: vCard 4's "--MMDD",
 * Apple's X-APPLE-OMIT-YEAR (the year it writes instead, 1604) or a year before 1800.
 */
export function birthday({ value, params }) {
  const m = /^(\d{4}|--)-?(\d{2})-?(\d{2})/.exec(value ?? '');
  if (!m) return null;
  // a year before 1800 is a stand-in for "not known" (Apple writes 1604, not always with the parameter)
  const year = m[1] === '--' || params?.['X-APPLE-OMIT-YEAR'] === m[1] || Number(m[1]) < 1800 ? null : Number(m[1]);
  return { year, month: Number(m[2]), day: Number(m[3]) };
}

/** The contacts with a birthday in a vCard text: [{ name, year, month, day }]. */
export function parseBirthdays(text) {
  const out = [];
  let cur = null;
  for (const line of lines(text)) {
    if (/^BEGIN:VCARD$/i.test(line)) cur = {};
    else if (/^END:VCARD$/i.test(line)) {
      const name = cur?.fn || cur?.n;
      if (cur?.bday && name) out.push({ name, ...cur.bday });
      cur = null;
    } else if (cur) {
      const p = property(line.replace(/^item\d+\./i, ''));
      const text = (v) => v.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').trim();
      if (p.name === 'FN') cur.fn = text(p.value);
      else if (p.name === 'N') cur.n = p.value.split(';').slice(0, 2).reverse().map(text).filter(Boolean).join(' ');
      else if (p.name === 'BDAY') cur.bday = birthday(p);
    }
  }
  return out;
}

/**
 * The birthdays from day `from` ("2026-12-29") for `days` days: { date: "YYYY-MM-DD", name, age }
 * (age null when the year is not known). Feb 29 falls on Feb 28 in other years.
 */
export function upcoming(people, from, days) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = start + days * DAY;
  const out = [];
  for (let y = new Date(start).getUTCFullYear(); y <= new Date(end).getUTCFullYear(); y++) {
    for (const p of people) {
      const leap = new Date(Date.UTC(y, 1, 29)).getUTCMonth() === 1;
      const at = Date.UTC(y, p.month - 1, p.month === 2 && p.day === 29 && !leap ? 28 : p.day);
      if (at < start || at >= end) continue;
      out.push({ date: new Date(at).toISOString().slice(0, 10), name: p.name, age: p.year && y > p.year ? y - p.year : null });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** Everyone with a birthday in the account's address books (as a CardDAV client finds them). */
export async function davBirthdays(ctx, it) {
  const start = await dav(ctx, it, new URL(it.url), 'PROPFIND', 0, `<?xml version="1.0" encoding="utf-8"?><d:propfind ${CARD_NS}><d:prop><d:current-user-principal/></d:prop></d:propfind>`);
  const principalHref = hrefIn(xmlElement(start.xml, 'current-user-principal'));
  const principal = principalHref ? new URL(principalHref, start.url) : new URL(start.url);
  const homes = await dav(ctx, it, principal, 'PROPFIND', 0, `<?xml version="1.0" encoding="utf-8"?><d:propfind ${CARD_NS}><d:prop><card:addressbook-home-set/></d:prop></d:propfind>`);
  const homeHref = hrefIn(xmlElement(homes.xml, 'addressbook-home-set'));
  const home = homeHref ? new URL(homeHref, homes.url) : principal;
  const list = await dav(ctx, it, home, 'PROPFIND', 1, `<?xml version="1.0" encoding="utf-8"?><d:propfind ${CARD_NS}><d:prop><d:resourcetype/></d:prop></d:propfind>`);
  const books = xmlResponses(list.xml)
    .filter((r) => xmlElement(xmlElement(r, 'resourcetype'), 'addressbook') !== null)
    .map((r) => new URL(hrefIn(r), list.url).href);
  const query = `<?xml version="1.0" encoding="utf-8"?><card:addressbook-query ${CARD_NS}><d:prop><card:address-data>`
    + '<card:prop name="FN"/><card:prop name="N"/><card:prop name="BDAY"/></card:address-data></d:prop>'
    + '<card:filter><card:prop-filter name="BDAY"/></card:filter></card:addressbook-query>';
  const people = [];
  for (const book of books) {
    const { xml } = await dav(ctx, it, book, 'REPORT', 1, query);
    for (const r of xmlResponses(xml)) people.push(...parseBirthdays(xmlText(xmlElement(r, 'address-data') ?? '')));
  }
  return people;
}


// ---------------------------------------------------------------- Google (OAuth 2.0)

const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';

/**
 * An access token for a Google integration from its refresh token (kept until it expires).
 * `url` (tests) replaces Google's hosts, the token endpoint included.
 */
async function googleToken(ctx, it, fresh = false) {
  if (!it.clientId || !it.clientSecret || !it.refreshToken) throw new Error(`${it.name ?? 'Google'}: needs clientId, clientSecret and refreshToken`);
  const key = `google token ${it.clientId} ${it.refreshToken.slice(-8)}`;
  const cached = ctx.cache?.get(key);
  if (!fresh && cached && cached.until > Date.now()) return cached.token;
  const res = await ctx.fetch(it.url ? `${String(it.url).replace(/\/+$/, '')}/token` : GOOGLE_TOKEN, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
    body: new URLSearchParams({ client_id: it.clientId, client_secret: it.clientSecret, refresh_token: it.refreshToken, grant_type: 'refresh_token' }).toString(),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access_token) {
    // invalid_grant: the refresh token was revoked, or expired (an app left in Testing)
    throw new Error(`Google token answered ${res.ok ? 401 : res.status}${body?.error ? ` (${body.error})` : ''}`);
  }
  const life = Number(body.expires_in) > 0 ? Number(body.expires_in) * 1000 : 3600_000;
  ctx.cache?.set(key, { token: body.access_token, until: Date.now() + life - 60_000 });
  return body.access_token;
}

/** GET a Google API as JSON, with a new token once on a 401; `what` names it in errors. */
async function googleGet(ctx, it, url, what) {
  const ask = async (fresh) => ctx.fetch(url, { headers: { accept: 'application/json', authorization: `Bearer ${await googleToken(ctx, it, fresh)}` } });
  let res = await ask(false);
  if (res.status === 401) res = await ask(true);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    // e.g. 403 (SERVICE_DISABLED): the API is not enabled in the Google Cloud project
    const reason = body?.error?.details?.find?.((d) => d.reason)?.reason ?? body?.error?.status;
    throw new Error(`${what} answered ${res.status}${reason ? ` (${reason})` : ''}`);
  }
  return res.json();
}

/** Everyone with a birthday in the Google account's contacts (People API). */
export async function googleBirthdays(ctx, it) {
  const api = String(it.url ?? 'https://people.googleapis.com').replace(/\/+$/, '');
  const people = [];
  let page = null;
  for (let n = 0; n < 20; n++) {
    const q = new URLSearchParams({ personFields: 'names,birthdays', pageSize: '1000', ...(page ? { pageToken: page } : {}) });
    const body = await googleGet(ctx, it, `${api}/v1/people/me/connections?${q}`, 'Google People');
    for (const p of body.connections ?? []) {
      const name = p.names?.find((x) => x.metadata?.primary)?.displayName ?? p.names?.[0]?.displayName;
      const date = p.birthdays?.find((b) => b.date?.month && b.date?.day)?.date;
      if (!name || !date) continue;
      people.push({ name, month: date.month, day: date.day, year: date.year && date.year >= 1800 ? date.year : null });
    }
    page = body.nextPageToken;
    if (!page) break;
  }
  return people;
}

const TYPES = ['icloud', 'carddav', 'google'];

export default {
  async fetch(ctx) {
    const o = ctx.options;
    let integrations = o.integrations ?? [];
    if (typeof integrations === 'string') integrations = JSON.parse(integrations);
    const today = dayIn(new Date(), o.timezone);
    const days = Math.min(400, Math.max(1, Number(o.days) || 366));
    const birthdays = [];
    const failed = [];
    await Promise.all(integrations.map(async (raw, i) => {
      const it = raw?.type === 'icloud' ? { ...raw, url: raw.url ?? ICLOUD } : raw;
      const label = it?.name ?? it?.type ?? `integrations[${i}]`;
      try {
        if (!TYPES.includes(it?.type)) throw new Error(`integrations[${i}]: type must be icloud, carddav or google`);
        if (!it.url && it.type === 'carddav') throw new Error(`integrations[${i}]: carddav needs url`);
        if (it.type !== 'google' && (!it.username || !it.password)) throw new Error(`${label}: needs username and password`);
        const key = it.type === 'google' ? `contacts google ${it.clientId} ${String(it.refreshToken ?? '').slice(-8)}` : `contacts ${it.url} ${it.username}`;
        let found = ctx.cache?.get(key);
        if (!found || found.until <= Date.now()) {
          found = { people: await (it.type === 'google' ? googleBirthdays(ctx, it) : davBirthdays(ctx, it)), until: Date.now() + DISCOVERY };
          ctx.cache?.set(key, found);
        }
        for (const b of upcoming(found.people, today, days)) birthdays.push({ ...b, color: it.color ?? COLORS[it.type], source: label });
      } catch (err) {
        ctx.log.warn(err.message);
        failed.push(label);
      }
    }));
    if (integrations.length > 0 && failed.length === integrations.length) throw new Error(`Contacts: no integration answered (${failed.join(', ')})`);
    birthdays.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
    return {
      blocks: [],
      // today in the widget's time zone: the server cannot know the viewer's
      attributes: { birthdaysToday: birthdays.filter((b) => b.date === today).length, failed: failed.length },
      contacts: { view: o.view ?? 'birthdays', today, days, timezone: o.timezone ?? null, maxItems: Math.max(1, Number(o.maxItems) || 10), birthdays, failed },
    };
  },
};

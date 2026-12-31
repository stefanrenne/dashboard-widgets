// Calendar: events from Sonarr, Radarr, Lidarr and Readarr (their calendar APIs), iCal feeds,
// CalDAV accounts (icloud-calendar, or caldav-calendar for Nextcloud, Fastmail: their calendars
// found from the account) and Google Calendar (google-calendar, OAuth with a refresh token), and
// the birthdays of your contacts (icloud-birthdays, carddav-birthdays, google-birthdays), for the
// month in view (or the agenda's days), as homepage's calendar widget. An
// integration of an *arr takes the service on the dashboard with that widget (the dashboard fills in
// its url, key and href) or gives url and key itself. client.js draws the month or the agenda.

const DAY = 86400_000;

const pad = (n) => String(n).padStart(2, '0');
/** A day "2026-10-23" in a time zone (UTC when it is not set or not known). */
export function dayIn(date, zone) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: zone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
}
/** How many events fall on a day ("2026-10-23") in a time zone; all-day events carry their day in UTC. */
export function eventsOn(events, day, zone) {
  return events.filter((e) => (e.allDay ? e.date.slice(0, 10) : dayIn(new Date(e.date), zone)) === day).length;
}
/**
 * The events the card shows: the agenda's list (at most maxEvents), or the month in view's
 * events, its days counted in the widget's time zone (all-day events by their date).
 */
export function shownEvents(events, { view, month, maxEvents, zone }) {
  if (view === 'agenda') return Math.min(events.length, maxEvents);
  return events.filter((e) => (e.allDay ? e.date.slice(0, 7) : dayIn(new Date(e.date), zone).slice(0, 7)) === month).length;
}
const isoDay = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** The days to ask for: the month in view with a week around it, or the agenda's days. */
// startDay/endDay: the days themselves ("YYYY-MM-DD", the end not included), for all-day events;
// start/end: the moments, for the others. The agenda's days start today in `timezone`.
export function range({ view, previousDays = 0, days = 62, month, timezone }, now = new Date()) {
  if (view === 'agenda') {
    const back = Math.max(0, Number(previousDays) || 0);
    const ahead = Math.min(400, Math.max(1, Number(days) || 62));
    const first = Date.parse(`${dayIn(now, timezone)}T00:00:00Z`) - back * DAY;
    const last = first + (back + ahead) * DAY;
    const at = (t) => { const d = new Date(t); return zoned(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, timezone); };
    return { start: at(first), end: at(last), startDay: isoDay(new Date(first)), endDay: isoDay(new Date(last)) };
  }
  const m = /^(\d{4})-(\d{2})$/.exec(month ?? '');
  const year = m ? Number(m[1]) : now.getUTCFullYear();
  const mon = m ? Number(m[2]) - 1 : now.getUTCMonth();
  const start = new Date(Date.UTC(year, mon, 1) - 7 * DAY);
  const end = new Date(Date.UTC(year, mon + 1, 1) + 7 * DAY);
  return { start, end, startDay: isoDay(start), endDay: isoDay(end) };
}

// ---------------------------------------------------------------- iCal (RFC 5545, the common part)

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

/** A date-time in a zone (IANA name) to a Date, without libraries: correct the offset once. */
function zoned(y, mo, d, h, mi, s, zone) {
  const guess = Date.UTC(y, mo, d, h, mi, s);
  if (!zone) return new Date(guess);
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(guess)).map((p) => [p.type, p.value]));
    const asZone = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
    return new Date(guess - (asZone - guess));
  } catch {
    return new Date(guess);
  }
}

/** DTSTART/DTEND value -> { date, allDay }. Floating times count as UTC. */
export function icalDate({ value, params }) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value ?? '');
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined || params?.VALUE === 'DATE') return { date: new Date(Date.UTC(+y, +mo - 1, +d)), allDay: true, wall: Date.UTC(+y, +mo - 1, +d), zone: null };
  const wall = Date.UTC(+y, +mo - 1, +d, +h, +mi, +s);
  const zone = z ? null : params?.TZID ?? null;
  return { date: zone ? zoned(+y, +mo - 1, +d, +h, +mi, +s, zone) : new Date(wall), allDay: false, wall, zone };
}

const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/**
 * Occurrences of an event between start and end; RRULE with FREQ, INTERVAL, COUNT, UNTIL and
 * (weekly) BYDAY. Repeats are counted on the event's wall clock and then put in its time zone,
 * so a weekly 09:00 stays 09:00 across a daylight saving change.
 */
export function occurrences(event, start, end) {
  const first = event.start.wall ?? event.start.date.getTime();
  const length = event.end ? event.end.date.getTime() - event.start.date.getTime() : 0;
  const out = [];
  const real = (wall) => {
    if (!event.start.zone) return wall;
    const d = new Date(wall);
    return zoned(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), event.start.zone).getTime();
  };
  const add = (wall) => {
    const t = real(wall);
    if (t + length >= start.getTime() && t < end.getTime() && !event.exdates.has(t)) out.push(t);
  };
  if (!event.rrule) {
    add(first);
    return out;
  }
  const r = Object.fromEntries(event.rrule.split(';').map((p) => p.split('=')));
  const interval = Math.max(1, Number(r.INTERVAL) || 1);
  const untilDate = r.UNTIL ? icalDate({ value: r.UNTIL }) : null;
  const until = untilDate ? (untilDate.allDay ? untilDate.wall + DAY - 1 : untilDate.date.getTime() + (first - event.start.date.getTime())) : Infinity;
  const count = r.COUNT ? Number(r.COUNT) : Infinity;
  const days = r.BYDAY ? r.BYDAY.split(',').map((d) => WEEKDAYS.indexOf(d.slice(-2))).filter((d) => d >= 0) : null;
  let n = 0;
  const base = new Date(first);
  for (let i = 0; i < 2000 && n < count; i++) {
    let times;
    if (r.FREQ === 'DAILY') times = [first + i * interval * DAY];
    else if (r.FREQ === 'WEEKLY') {
      const weekStart = first + i * interval * 7 * DAY - base.getUTCDay() * DAY;
      times = (days ?? [base.getUTCDay()]).sort((a, b) => a - b).map((d) => weekStart + d * DAY).filter((t) => t >= first);
    } else if (r.FREQ === 'MONTHLY') times = [Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + i * interval, base.getUTCDate(), base.getUTCHours(), base.getUTCMinutes())];
    else if (r.FREQ === 'YEARLY') times = [Date.UTC(base.getUTCFullYear() + i * interval, base.getUTCMonth(), base.getUTCDate(), base.getUTCHours(), base.getUTCMinutes())];
    else break;
    for (const t of times) {
      if (t > until || n >= count) return out;
      n++;
      add(t);
    }
    if (times.length && real(times[0]) >= end.getTime()) break;
  }
  return out;
}

/** VEVENTs of an iCalendar text: { uid, title, start, end, rrule, exdates, url, location }. */
export function parseIcal(text) {
  const events = [];
  let cur = null;
  for (const line of lines(text)) {
    if (line === 'BEGIN:VEVENT') cur = { exdates: new Set() };
    else if (line === 'END:VEVENT') { if (cur?.start) events.push(cur); cur = null; }
    else if (cur) {
      const p = property(line);
      if (p.name === 'SUMMARY') cur.title = p.value.replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ');
      else if (p.name === 'DTSTART') cur.start = icalDate(p);
      else if (p.name === 'DTEND') cur.end = icalDate(p);
      else if (p.name === 'RRULE') cur.rrule = p.value;
      else if (p.name === 'EXDATE') for (const v of p.value.split(',')) { const d = icalDate({ value: v, params: p.params }); if (d) cur.exdates.add(d.date.getTime()); }
      else if (p.name === 'URL') cur.url = p.value;
      else if (p.name === 'UID') cur.uid = p.value;
      else if (p.name === 'RECURRENCE-ID') cur.recurrenceId = icalDate(p);
      else if (p.name === 'STATUS') cur.cancelled = p.value === 'CANCELLED';
    }
  }
  // a changed (or cancelled) occurrence of a repeating event replaces that occurrence
  for (const e of events) {
    if (!e.recurrenceId) continue;
    for (const master of events) if (master.rrule && master.uid === e.uid) master.exdates.add(e.recurrenceId.date.getTime());
  }
  return events.filter((e) => !e.cancelled);
}

/** The occurrences of an iCalendar text's events in the range, as calendar events. */
function icalEvents(text, r, prefix, extra = {}) {
  const out = [];
  for (const e of parseIcal(text)) {
    for (const t of occurrences(e, r.start, r.end)) {
      out.push({ date: new Date(t).toISOString(), allDay: e.start.allDay, title: prefix ? `${prefix}: ${e.title ?? ''}` : e.title ?? '', url: e.url ?? null, ...extra });
    }
  }
  return out;
}

// ---------------------------------------------------------------- CalDAV (RFC 4791, the common part)

const ICLOUD = 'https://caldav.icloud.com';
const NS = 'xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:a="http://apple.com/ns/ical/"';
const PROPFIND = (props) => `<?xml version="1.0" encoding="utf-8"?><d:propfind ${NS}><d:prop>${props}</d:prop></d:propfind>`;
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
  if (res.status !== 207 && !res.ok) throw new Error(`${it.name ?? (/birthdays/.test(it.type) ? 'CardDAV' : 'CalDAV')} answered ${res.status}`);
  return { xml: await res.text(), url: res.url || String(url) };
}

/**
 * The account's event calendars: { url, name, color }. Found as a CalDAV client does: the
 * account's principal, its calendar home, the calendars in it (not the reminder lists).
 */
export async function davCalendars(ctx, it) {
  const start = await dav(ctx, it, new URL(it.url), 'PROPFIND', 0, PROPFIND('<d:current-user-principal/>'));
  const principalHref = hrefIn(xmlElement(start.xml, 'current-user-principal'));
  const principal = principalHref ? new URL(principalHref, start.url) : new URL(start.url);
  const homes = await dav(ctx, it, principal, 'PROPFIND', 0, PROPFIND('<c:calendar-home-set/>'));
  const homeHref = hrefIn(xmlElement(homes.xml, 'calendar-home-set'));
  const home = homeHref ? new URL(homeHref, homes.url) : principal;
  const list = await dav(ctx, it, home, 'PROPFIND', 1, PROPFIND('<d:resourcetype/><d:displayname/><a:calendar-color/><c:supported-calendar-component-set/>'));
  const out = [];
  for (const r of xmlResponses(list.xml)) {
    const href = hrefIn(r);
    if (!href || xmlElement(xmlElement(r, 'resourcetype'), 'calendar') === null) continue;
    const components = xmlElement(r, 'supported-calendar-component-set');
    if (components && !/name=["']VEVENT["']/i.test(components)) continue;
    const color = xmlText(xmlElement(r, 'calendar-color'));
    out.push({ url: new URL(href, list.url).href, name: xmlText(xmlElement(r, 'displayname')) || null, color: /^#[0-9a-f]{3,8}$/i.test(color) ? color : null });
  }
  return out;
}

const davTime = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const CALENDAR_QUERY = ({ start, end }) => `<?xml version="1.0" encoding="utf-8"?><c:calendar-query ${NS}><d:prop><c:calendar-data/></d:prop>`
  + `<c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT"><c:time-range start="${davTime(start)}" end="${davTime(end)}"/></c:comp-filter></c:comp-filter></c:filter></c:calendar-query>`;
const DISCOVERY = 3600_000; // the calendars are looked up again after an hour

// ---------------------------------------------------------------- Google (OAuth 2.0)

// ---------------------------------------------------------------- birthdays (vCard, RFC 6350, the common part)

const ICLOUD_CONTACTS = 'https://contacts.icloud.com';
const CARD_NS = 'xmlns:d="DAV:" xmlns:card="urn:ietf:params:xml:ns:carddav"';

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
 * The birthdays on the days from `startDay` to `endDay` (not included): { date: "YYYY-MM-DD",
 * name, age } (age null when the year is not known). Feb 29 falls on Feb 28 in other years.
 */
export function birthdaysIn(people, startDay, endDay) {
  const start = Date.parse(`${startDay}T00:00:00Z`);
  const end = Date.parse(`${endDay}T00:00:00Z`);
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
  const find = (prop) => `<?xml version="1.0" encoding="utf-8"?><d:propfind ${CARD_NS}><d:prop>${prop}</d:prop></d:propfind>`;
  const start = await dav(ctx, it, new URL(it.url), 'PROPFIND', 0, find('<d:current-user-principal/>'));
  const principalHref = hrefIn(xmlElement(start.xml, 'current-user-principal'));
  const principal = principalHref ? new URL(principalHref, start.url) : new URL(start.url);
  const homes = await dav(ctx, it, principal, 'PROPFIND', 0, find('<card:addressbook-home-set/>'));
  const homeHref = hrefIn(xmlElement(homes.xml, 'addressbook-home-set'));
  const home = homeHref ? new URL(homeHref, homes.url) : principal;
  const list = await dav(ctx, it, home, 'PROPFIND', 1, find('<d:resourcetype/>'));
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

// ---------------------------------------------------------------- integrations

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

const COLORS = {
  sonarr: 'teal', radarr: 'amber', lidarr: 'green', readarr: 'rose', ical: 'zinc',
  'caldav-calendar': 'sky', 'icloud-calendar': 'sky', 'google-calendar': 'blue',
  'icloud-birthdays': 'pink', 'carddav-birthdays': 'pink', 'google-birthdays': 'pink',
};
// the names before 0.9.0
const RENAMED = { icloud: 'icloud-calendar', caldav: 'caldav-calendar', google: 'google-calendar' };
const BIRTHDAYS_READ = 3600_000; // the contacts are read again after an hour

async function arr(ctx, it, version, path, { start, end }, extra) {
  const url = new URL(`${String(it.url).replace(/\/+$/, '')}/api/${version}/${path}`);
  url.search = new URLSearchParams({ start: start.toISOString(), end: end.toISOString(), unmonitored: String(it.unmonitored ?? false), ...extra }).toString();
  const res = await ctx.fetch(url, { headers: { 'X-Api-Key': it.key ?? '', accept: 'application/json' } });
  if (!res.ok) throw new Error(`${it.type} calendar answered ${res.status}`);
  return res.json();
}

// baseUrl, else the href of the service the dashboard took the url and key from
const link = (it, path) => {
  const base = it.baseUrl ?? it.href;
  return base ? `${String(base).replace(/\/+$/, '')}/${path}` : null;
};

const SOURCES = {
  async sonarr(ctx, it, r) {
    return (await arr(ctx, it, 'v3', 'calendar', r, { includeSeries: 'true' })).map((e) => ({
      date: e.airDateUtc, title: e.series?.title ?? e.title, detail: `S${pad(e.seasonNumber)}E${pad(e.episodeNumber)}`, done: e.hasFile === true,
      url: e.series?.titleSlug ? link(it, `series/${e.series.titleSlug}`) : null,
    }));
  },
  async radarr(ctx, it, r) {
    const out = [];
    for (const m of await arr(ctx, it, 'v3', 'calendar', r)) {
      for (const [field, detail] of [['inCinemas', 'inCinemas'], ['physicalRelease', 'physicalRelease'], ['digitalRelease', 'digitalRelease']]) {
        if (m[field]) out.push({ date: m[field], allDay: true, title: m.title, detailKey: detail, done: m.hasFile === true, url: m.titleSlug ? link(it, `movie/${m.titleSlug}`) : null });
      }
    }
    return out;
  },
  async lidarr(ctx, it, r) {
    return (await arr(ctx, it, 'v1', 'calendar', r, { includeArtist: 'true' })).map((e) => ({
      date: e.releaseDate, allDay: true, title: `${e.artist?.artistName ?? ''} - ${e.title}`.replace(/^ - /, ''), done: (e.statistics?.percentOfTracks ?? 0) >= 100,
    }));
  },
  async readarr(ctx, it, r) {
    return (await arr(ctx, it, 'v1', 'calendar', r, { includeAuthor: 'true' })).map((e) => ({
      date: e.releaseDate, allDay: true, title: `${e.author?.authorName ?? ''} - ${e.title}`.replace(/^ - /, ''), done: (e.statistics?.bookFileCount ?? 0) > 0,
    }));
  },
  async ical(ctx, it, r) {
    const res = await ctx.fetch(String(it.url).replace(/^webcal:/, 'https:'), { headers: { accept: 'text/calendar' } });
    if (!res.ok) throw new Error(`${it.name ?? 'ical'} answered ${res.status}`);
    return icalEvents(await res.text(), r, it.showName && it.name ? it.name : null);
  },
  async 'google-calendar'(ctx, it, r) {
    const api = String(it.url ?? 'https://www.googleapis.com').replace(/\/+$/, '');
    const key = `google calendars ${it.clientId} ${String(it.refreshToken ?? '').slice(-8)}`;
    let found = ctx.cache?.get(key);
    if (!found || found.until <= Date.now()) {
      const list = await googleGet(ctx, it, `${api}/calendar/v3/users/me/calendarList?minAccessRole=reader&maxResults=250`, 'Google Calendar');
      found = {
        calendars: (list.items ?? []).filter((c) => !c.hidden && !c.deleted)
          .map((c) => ({ id: c.id, name: c.summaryOverride ?? c.summary ?? c.id, color: /^#[0-9a-f]{3,8}$/i.test(c.backgroundColor ?? '') ? c.backgroundColor : null, shown: c.selected === true || c.primary === true })),
        until: Date.now() + DISCOVERY,
      };
      ctx.cache?.set(key, found);
    }
    // the calendars named, else those shown in Google Calendar (ticked in its list)
    const wanted = Array.isArray(it.calendars) ? it.calendars.map((n) => String(n).toLowerCase()) : null;
    const calendars = found.calendars.filter((c) => (wanted ? wanted.includes(String(c.name).toLowerCase()) : c.shown));
    if (wanted && calendars.length === 0) throw new Error(`${it.name ?? 'Google'}: none of the calendars ${it.calendars.join(', ')} (there are ${found.calendars.map((c) => c.name).join(', ')})`);
    try {
      const lists = await Promise.all(calendars.map(async (cal) => {
        const out = [];
        let page = null;
        for (let n = 0; n < 5; n++) {
          const q = new URLSearchParams({ timeMin: r.start.toISOString(), timeMax: r.end.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '2500', ...(page ? { pageToken: page } : {}) });
          const body = await googleGet(ctx, it, `${api}/calendar/v3/calendars/${encodeURIComponent(cal.id)}/events?${q}`, 'Google Calendar');
          for (const e of body.items ?? []) {
            if (e.status === 'cancelled' || !e.start) continue;
            const allDay = Boolean(e.start.date);
            out.push({
              date: allDay ? `${e.start.date}T00:00:00.000Z` : e.start.dateTime, allDay,
              title: it.showName ? `${cal.name}: ${e.summary ?? ''}` : e.summary ?? '',
              url: e.htmlLink ?? null, color: it.color ?? cal.color, source: cal.name,
            });
          }
          page = body.nextPageToken;
          if (!page) break;
        }
        return out;
      }));
      return lists.flat();
    } catch (err) {
      ctx.cache?.delete(key);
      throw err;
    }
  },
  async 'caldav-calendar'(ctx, it, r) {
    if (!it.username || !it.password) throw new Error(`${it.name ?? 'CalDAV'}: needs username and password`);
    const key = `caldav ${it.url} ${it.username}`;
    let found = ctx.cache?.get(key);
    if (!found || found.until <= Date.now()) {
      found = { calendars: await davCalendars(ctx, it), until: Date.now() + DISCOVERY };
      ctx.cache?.set(key, found);
    }
    const wanted = Array.isArray(it.calendars) ? it.calendars.map((n) => String(n).toLowerCase()) : null;
    const calendars = found.calendars.filter((c) => !wanted || wanted.includes(String(c.name).toLowerCase()));
    if (wanted && calendars.length === 0) throw new Error(`${it.name ?? 'CalDAV'}: none of the calendars ${it.calendars.join(', ')} (there are ${found.calendars.map((c) => c.name).join(', ')})`);
    try {
      const lists = await Promise.all(calendars.map(async (cal) => {
        const { xml } = await dav(ctx, it, cal.url, 'REPORT', 1, CALENDAR_QUERY(r));
        const extra = { color: it.color ?? cal.color, source: cal.name ?? it.name };
        return xmlResponses(xml).flatMap((resp) => icalEvents(xmlText(xmlElement(resp, 'calendar-data') ?? ''), r, it.showName ? cal.name : null, extra));
      }));
      return lists.flat();
    } catch (err) {
      ctx.cache?.delete(key); // a calendar may be gone: look them up again next time
      throw err;
    }
  },
  async 'carddav-birthdays'(ctx, it, r) {
    if (!it.username || !it.password) throw new Error(`${it.name ?? 'CardDAV'}: needs username and password`);
    return birthdays(ctx, it, r, `birthdays ${it.url} ${it.username}`, () => davBirthdays(ctx, it));
  },
  async 'google-birthdays'(ctx, it, r) {
    return birthdays(ctx, it, r, `birthdays google ${it.clientId} ${String(it.refreshToken ?? '').slice(-8)}`, () => googleBirthdays(ctx, it));
  },
};

/** The birthdays in the range as all-day events, the contacts kept for an hour. */
async function birthdays(ctx, it, r, key, read) {
  let found = ctx.cache?.get(key);
  if (!found || found.until <= Date.now()) {
    found = { people: await read(), until: Date.now() + BIRTHDAYS_READ };
    ctx.cache?.set(key, found);
  }
  return birthdaysIn(found.people, r.startDay, r.endDay).map((b) => ({
    date: `${b.date}T00:00:00.000Z`, allDay: true, title: b.name, birthday: true, age: b.age,
    ...(b.age ? { detailKey: 'turnsAge', detailVars: { age: b.age } } : {}),
  }));
}

const TYPES = ['sonarr', 'radarr', 'lidarr', 'readarr', 'ical', 'icloud-calendar', 'caldav-calendar', 'google-calendar', 'icloud-birthdays', 'carddav-birthdays', 'google-birthdays'];

export default {
  async fetch(ctx) {
    const o = ctx.options;
    const r = range({ ...o, month: ctx.params?.month });
    // the agenda's days are the time zone's: its sources are asked for a day more on each side,
    // what falls outside is left out below (the month has a week around it already)
    const asked = o.view === 'agenda' ? { ...r, start: new Date(r.start.getTime() - DAY), end: new Date(r.end.getTime() + DAY) } : r;
    let integrations = o.integrations ?? [];
    if (typeof integrations === 'string') integrations = JSON.parse(integrations);
    const events = [];
    const failed = [];
    await Promise.all(integrations.map(async (it, i) => {
      // homepage's form puts showName and unmonitored under params; a key on the integration wins
      if (it?.params && typeof it.params === 'object') it = { ...it.params, ...it };
      if (RENAMED[it?.type]) it = { ...it, type: RENAMED[it.type] };
      // icloud-* is CalDAV or CardDAV at iCloud; caldav-calendar without a url went there too (0.23.0) and still does
      if (it?.type === 'icloud-calendar' || it?.type === 'caldav-calendar') it = { ...it, url: it.url ?? ICLOUD };
      if (it?.type === 'icloud-birthdays') it = { ...it, url: it.url ?? ICLOUD_CONTACTS };
      const source = SOURCES[{ 'icloud-calendar': 'caldav-calendar', 'icloud-birthdays': 'carddav-birthdays' }[it?.type] ?? it?.type];
      try {
        if (!source) throw new Error(`integrations[${i}]: type must be ${TYPES.join(', ')}`);
        if (!it.url && !it.type.startsWith('google-')) throw new Error(`integrations[${i}]: needs ${it.type.endsWith('-birthdays') ? 'url' : `a ${it.type} service on the dashboard, or url`}`);
        for (const e of await source(ctx, it, asked)) {
          const at = Date.parse(e.date);
          // Radarr returns a movie when any of its dates falls in the range; keep the dates that do
          // (an all-day event by its day, the others by the moment)
          if (!Number.isFinite(at) || (e.allDay ? e.date.slice(0, 10) < r.startDay || e.date.slice(0, 10) >= r.endDay : at < r.start.getTime() || at >= r.end.getTime())) continue;
          events.push({ ...e, date: new Date(at).toISOString(), color: e.color ?? it.color ?? COLORS[it.type], source: e.source ?? it.name ?? it.service_name ?? it.type });
        }
      } catch (err) {
        ctx.log.warn(err.message);
        failed.push(it?.name ?? it?.service_name ?? it?.type ?? `integrations[${i}]`);
      }
    }));
    events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
    if (integrations.length > 0 && failed.length === integrations.length) throw new Error(`Calendar: no integration answered (${failed.join(', ')})`);
    const view = o.view ?? 'monthly';
    const month = isoDay(new Date(r.start.getTime() + 8 * DAY)).slice(0, 7);
    const maxEvents = Math.max(1, Number(o.maxEvents) || 10);
    return {
      blocks: [],
      attributes: { events: shownEvents(events, { view, month, maxEvents, zone: o.timezone }), failed: failed.length },
      calendar: {
        view,
        month,
        firstDayInWeek: o.firstDayInWeek ?? 'monday',
        maxEvents,
        showTime: o.showTime === true,
        dimDone: o.dimDone === true,
        days: view === 'agenda' ? Math.min(400, Math.max(1, Number(o.days) || 62)) : null,
        // every integration is one of birthdays: the agenda of one day says no one has a birthday
        birthdaysOnly: integrations.length > 0 && integrations.every((it) => String(it?.type).endsWith('-birthdays')),
        timezone: o.timezone ?? null,
        previousDays: Math.max(0, Number(o.previousDays) || 0),
        events,
        failed,
      },
    };
  },
};

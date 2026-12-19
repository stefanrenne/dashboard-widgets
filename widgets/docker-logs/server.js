// The last lines of one container's log from the Docker Engine API (a read-only GET call).
// client.js draws them; error lines are marked and counted for a service's filter:.

const MAX_LINES = 100;
const SCAN = 1000; // lines read from Docker when a level or one stream picks some of them
const MAX_TEXT = 4000; // characters kept of one entry
const MAX_PARTS = 20; // lines kept of one entry (a stack trace, a JSON body)
// the level words, with the short forms of Go and .NET loggers (ERR, WRN, INF, DBG); debug and
// trace count as info, so "[debug] ... "error": ..." is no error
const ERRORS = 'error|erro|err|fatal|panic|exception|critical';
const WARNINGS = 'warn|warning|wrn';
const INFOS = 'info|inf|notice|debug|dbg|trace';
const LEVELS = { info: 1, warn: 2, error: 3 }; // `level`: the lowest one shown; all shows lines without a level too
const STREAMS = { 1: 'stdout', 2: 'stderr' };

/** A regex from the user's text, case-insensitive; text that is no valid regex matches as it is. */
export function pattern(text) {
  try {
    return new RegExp(text, 'i');
  } catch {
    return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
}

/**
 * Docker's log answer as `[{ stream, text }]`. Without a TTY it is multiplexed: frames of an
 * 8-byte header (stream 1 stdout or 2 stderr, three zero bytes, a big-endian length) and their
 * bytes; a container with a TTY sends plain text (all stdout). A line may span frames.
 */
export function demux(buf) {
  const framed = buf.length >= 8 && buf[0] <= 2 && buf[1] === 0 && buf[2] === 0 && buf[3] === 0;
  if (!framed) return split([{ stream: 'stdout', text: buf.toString('utf8') }]);
  const parts = [];
  for (let i = 0; i + 8 <= buf.length;) {
    const size = buf.readUInt32BE(i + 4);
    parts.push({ stream: STREAMS[buf[i]] ?? 'stdout', text: buf.subarray(i + 8, i + 8 + size).toString('utf8') });
    i += 8 + size;
  }
  return split(parts);
}

function split(parts) {
  const lines = [];
  const open = {}; // the unfinished line of each stream
  for (const { stream, text } of parts) {
    const pieces = ((open[stream] ?? '') + text).split('\n');
    open[stream] = pieces.pop();
    for (const p of pieces) lines.push({ stream, text: p });
  }
  for (const [stream, text] of Object.entries(open)) if (text) lines.push({ stream, text });
  return lines;
}

/**
 * Whether a line goes on with the entry before it: an indented line (a stack trace's "   at ...",
 * pretty-printed JSON) or one of only brackets (the "[" and "]" around a JSON body).
 */
export function continues(text) {
  return /^\s/.test(text) || /^[[\]{}(),]+\s*$/.test(text);
}

/** Colour codes and other control characters out, a trailing \r too; tabs stay. */
export function clean(text) {
  return text
    .replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, '')
    .replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')
    .slice(0, MAX_TEXT);
}

/**
 * Where Docker is: always a docker.yaml server, which the dashboard fills in for `server`
 * (`connection: docker`): the one named, the service's `server:` or the only one. A dashboard
 * without `connection:` passes the server's name as text instead.
 */
export function connection(options) {
  const { server } = options;
  if (typeof server === 'string') throw new Error(`Docker server "${server}" needs a newer dashboard`);
  if (server?.url) return { url: String(server.url), ...(server.tls ? { tls: server.tls } : {}) };
  if (server?.socket) return { socket: String(server.socket) };
  throw new Error('No Docker server: add one to docker.yaml, or give the service or widget server:');
}

const UNITS = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };

/** `maxAge` (30m, 24h, 7d) in seconds; null when not set. */
export function maxAge(text) {
  if (text === undefined || text === null || text === '') return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*([smhdw])\s*$/i.exec(String(text));
  if (!m || Number(m[1]) <= 0) throw new Error(`maxAge "${text}" is no age such as 30m, 24h or 7d`);
  return Number(m[1]) * UNITS[m[2].toLowerCase()];
}

export default {
  async fetch(ctx) {
    const { container, timestamps } = ctx.options;
    const conn = connection(ctx.options);
    const stream = ['stdout', 'stderr'].includes(ctx.options.stream) ? ctx.options.stream : 'all';
    const count = Math.min(MAX_LINES, Math.max(1, Math.floor(Number(ctx.options.lines) || 10)));
    const min = LEVELS[ctx.options.level] ?? 0;
    const age = maxAge(ctx.options.maxAge);
    const since = age === null ? null : Date.now() / 1000 - age; // seconds, as Docker's since
    const rule = (option, words) => pattern(ctx.options[option] ? String(ctx.options[option]) : `\\b(${words})\\b`);
    const isError = rule('errorPattern', ERRORS);
    const isWarn = rule('warnPattern', WARNINGS);
    const isInfo = rule('infoPattern', INFOS);
    // the level word that comes first wins: "[Warn] HTTP Error" and "WARN: Error when ..." are
    // warnings, "Error: [Info] ..." an error; at the same place the higher level
    const levelOf = (text) => {
      let best = { at: Infinity, level: 0 };
      for (const [re, level] of [[isError, 3], [isWarn, 2], [isInfo, 1]]) {
        const m = re.exec(text);
        if (m && m.index < best.at) best = { at: m.index, level };
      }
      return best.level;
    };

    const query = new URLSearchParams({
      stdout: String(stream !== 'stderr'),
      stderr: String(stream !== 'stdout'),
      timestamps: 'true',
      // an entry can take several lines, so more than `lines` of them
      tail: String(min || stream !== 'all' ? SCAN : Math.min(SCAN, count * 10)),
      ...(since === null ? {} : { since: String(Math.floor(since)) }),
    });
    const path = `/containers/${encodeURIComponent(container)}/logs?${query}`;
    // under url, so a proxy under a path (http://proxy.lan/docker) works too
    const res = conn.url
      ? await ctx.fetch(`${conn.url.replace(/\/+$/, '')}${path}`, conn.tls ? { tls: conn.tls } : {})
      : await ctx.fetch(path, { socketPath: conn.socket });
    if (res.status === 404) throw new Error(`Docker has no container "${container}"`);
    if (!res.ok) throw new Error(`Docker API answered ${res.status}`);

    // Entries: a line with the lines that go on with it (continues()), of the same stream.
    // Its first line gives the entry its time and its level.
    const entries = [];
    const last = {}; // the open entry of each stream
    for (const raw of demux(Buffer.from(await res.arrayBuffer()))) {
      if (stream !== 'all' && raw.stream !== stream) continue;
      const stamp = /^(\d{4}-\d\d-\d\dT[\d:.]+(?:Z|[+-]\d\d:\d\d)) ?/.exec(raw.text);
      const text = clean(stamp ? raw.text.slice(stamp[0].length) : raw.text).replace(/\s+$/, '');
      if (!text) continue;
      const open = last[raw.stream];
      if (open && continues(text)) {
        if (open.parts.length < MAX_PARTS) open.parts.push(text);
        else open.cut = true;
        continue;
      }
      const entry = { stream: raw.stream, parts: [text], stamp: stamp?.[1] };
      entries.push(entry);
      last[raw.stream] = entry;
    }

    const lines = [];
    for (const e of entries) {
      // Docker already leaves out older lines; checked here too, against the entry's own time
      if (since !== null && e.stamp && Date.parse(e.stamp) < since * 1000) continue;
      const level = levelOf(e.parts[0]);
      if (level < min) continue;
      const line = { stream: e.stream, text: `${e.parts.join('\n')}${e.cut ? '\n…' : ''}`.slice(0, MAX_TEXT) };
      if (timestamps && e.stamp && !Number.isNaN(Date.parse(e.stamp))) line.time = new Date(e.stamp).toISOString();
      if (level === 3) line.error = true;
      lines.push(line);
    }
    const shown = lines.slice(-count);
    const errors = shown.filter((l) => l.error).length;
    return {
      blocks: [],
      attributes: { attention: errors > 0, errors, lines: shown.length },
      logs: { container, filtered: min > 0 || since !== null, lines: shown },
    };
  },
};

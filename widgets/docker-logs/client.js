// The container's last log lines in a small terminal-style panel: monospace, newest at the
// bottom, error lines marked with colour and a ✕ (and the word for screen readers). The panel
// scrolls; it follows new lines unless the reader scrolled up.

class DashDockerLogs extends HTMLElement {
  connectedCallback() {
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host { display: block; }
      .log { margin: 0; padding: 6px 8px; list-style: none; max-height: 16rem; overflow: auto; border-radius: 6px;
        font-family: "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace; font-size: .75rem; line-height: 1.5;
        background: color-mix(in srgb, var(--dash-text) 6%, transparent); }
      .log:focus-visible { outline: 2px solid var(--dash-accent); outline-offset: 1px; }
      li { white-space: pre-wrap; overflow-wrap: anywhere; padding-inline-start: 2ch; text-indent: -2ch; }
      time { color: var(--dash-muted); margin-inline-end: .75em; }
      .error { color: var(--dash-error); font-weight: 500; }
      .mark { margin-inline-end: .5em; }
      .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .empty { margin: 0; font-size: .75rem; color: var(--dash-muted); }
      .failed { margin: 0; font-size: .75rem; color: var(--dash-error); overflow-wrap: anywhere; }
      @media (prefers-contrast: more) { .log { border: 1px solid var(--dash-border); } time { color: inherit; } }
    </style><div class="logs"></div>`;
    this.render();
  }
  set data(value) {
    this._data = value;
    this.render();
  }
  get data() {
    return this._data;
  }
  // the dashboard leaves showing a failed refresh to a widget with its own client.js
  set error(value) {
    this._error = value ?? null;
    this.render();
  }
  get error() {
    return this._error ?? null;
  }
  text(key) {
    return this.t?.(key) ?? key;
  }
  time(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString(document.documentElement.lang || undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  }
  render() {
    const root = this.shadowRoot?.querySelector('.logs');
    if (!root) return;
    const logs = this._data?.logs;
    const old = root.querySelector('.log');
    // follow new lines only when the reader is at the bottom (or it is the first render)
    const follow = !old || old.scrollHeight - old.scrollTop - old.clientHeight < 8;
    const scrollTop = old?.scrollTop ?? 0;
    root.replaceChildren();
    if (this._error) {
      const p = document.createElement('p');
      p.className = 'failed';
      p.setAttribute('role', 'alert');
      p.textContent = this._error;
      return root.append(p);
    }
    if (!logs) return;
    if (!logs.lines.length) {
      const p = document.createElement('p');
      p.className = 'empty';
      p.textContent = this.text(logs.filtered ? 'noMatches' : 'noLines');
      return root.append(p);
    }
    const list = document.createElement('ol');
    list.className = 'log';
    list.tabIndex = 0; // a panel that scrolls can be scrolled with the keyboard
    list.setAttribute('aria-label', this.text('logsOf').replace('{container}', logs.container ?? ''));
    for (const line of logs.lines) {
      const li = document.createElement('li');
      li.dir = 'auto';
      if (line.time) {
        const t = document.createElement('time');
        t.dateTime = line.time;
        t.textContent = this.time(line.time);
        li.append(t);
      }
      if (line.error) {
        li.className = 'error';
        const mark = document.createElement('span');
        mark.className = 'mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '✕';
        const word = document.createElement('span');
        word.className = 'sr';
        word.textContent = `${this.text('error')}: `;
        li.append(mark, word);
      }
      li.append(document.createTextNode(line.text));
      list.append(li);
    }
    root.append(list);
    list.scrollTop = follow ? list.scrollHeight : scrollTop;
  }
}
customElements.define('dash-docker-logs', DashDockerLogs);

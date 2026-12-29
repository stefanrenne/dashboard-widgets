// The coming birthdays of the contacts, one row each: the name, the age they turn and the day
// ("Today", "Tomorrow" or the date), today's marked. Days in the viewer's time zone (or
// `timezone`) and the page language.

// homepage's colour names (Tailwind 500)
const COLORS = {
  slate: '#64748b', gray: '#6b7280', zinc: '#71717a', neutral: '#737373', stone: '#78716c', red: '#ef4444', orange: '#f97316',
  amber: '#f59e0b', yellow: '#eab308', lime: '#84cc16', green: '#22c55e', emerald: '#10b981', teal: '#14b8a6', cyan: '#06b6d4',
  sky: '#0ea5e9', blue: '#3b82f6', indigo: '#6366f1', violet: '#8b5cf6', purple: '#a855f7', fuchsia: '#d946ef', pink: '#ec4899', rose: '#f43f5e',
};
const color = (c) => COLORS[c] ?? (/^#[0-9a-f]{3,8}$/i.test(c ?? '') ? c : 'var(--dash-accent)');
const DAY = 86400_000;

class DashContacts extends HTMLElement {
  connectedCallback() {
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host { display: block; font-size: .875rem; }
      ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
      li { display: flex; align-items: baseline; gap: 6px; padding: 3px 6px; border-radius: 4px; background: color-mix(in srgb, var(--dash-text) 6%, transparent); }
      li .bar { align-self: stretch; width: 3px; border-radius: 2px; flex: none; }
      li .t { flex: 1; min-width: 0; overflow-wrap: anywhere; }
      li .a { color: var(--dash-muted); font-size: .75rem; white-space: nowrap; }
      li .d { color: var(--dash-muted); font-size: .75rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
      li.now { background: color-mix(in srgb, var(--dash-accent) 22%, transparent); font-weight: 600; }
      li.now .d, li.now .a { color: inherit; }
      .hero { display: grid; gap: 6px; }
      .hero .p { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--c, var(--dash-accent)) 18%, transparent); border-inline-start: 4px solid var(--c, var(--dash-accent)); }
      .hero .cake { font-size: 2rem; line-height: 1; flex: none; }
      .hero .n { font-size: 1.125rem; font-weight: 600; overflow-wrap: anywhere; }
      .hero .s { font-size: .8125rem; color: var(--dash-muted); }
      .quiet { display: flex; align-items: center; gap: 8px; font-size: .8125rem; color: var(--dash-muted); }
      .quiet .cake { font-size: 1.25rem; opacity: .5; }
      .empty, .failed { font-size: .75rem; color: var(--dash-muted); }
      .failed { margin-top: 8px; color: var(--dash-warn); }
    </style><div class="box"></div>`;
    this.render();
  }
  set data(value) {
    this._data = value;
    this.render();
  }
  get data() {
    return this._data;
  }
  /** "YYYY-MM-DD" of a moment in a time zone (the viewer's when it is not set or not known). */
  dayKey(date, zone) {
    let f;
    try { f = new Intl.DateTimeFormat('en-CA', { timeZone: zone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }); } catch { f = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }); }
    const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
    return `${p.year}-${p.month}-${p.day}`;
  }
  render() {
    const root = this.shadowRoot;
    if (!root) return;
    const box = root.querySelector('.box');
    const t = this.t ?? ((k) => k);
    const lang = document.documentElement.lang || undefined;
    box.replaceChildren();
    if (this.error) {
      box.textContent = this.error;
      return;
    }
    const c = this._data?.contacts;
    if (Number(c?.days) === 1) this.todayOnly(box, c, t);
    else this.birthdays(box, c, t, lang);
    if (c?.failed?.length) {
      const f = document.createElement('div');
      f.className = 'failed';
      f.textContent = `${t('notAnswered')}: ${c.failed.join(', ')}`;
      box.append(f);
    }
  }
  /** days: 1, only today: each birthday large, with a cake and the age they turn. */
  todayOnly(box, c, t) {
    const today = this.dayKey(new Date(), c?.timezone);
    const now = (c?.birthdays ?? []).filter((b) => b.date === today).slice(0, c?.maxItems ?? 10);
    const cake = (cls) => { const s = document.createElement('span'); s.className = cls; s.setAttribute('aria-hidden', 'true'); s.textContent = '🎂'; return s; };
    if (!now.length) {
      const q = document.createElement('div');
      q.className = 'quiet';
      const text = document.createElement('span');
      text.textContent = t('noBirthdaysToday');
      q.append(cake('cake'), text);
      box.append(q);
      return;
    }
    const hero = document.createElement('div');
    hero.className = 'hero';
    for (const b of now) {
      const p = document.createElement('div');
      p.className = 'p';
      p.style.setProperty('--c', color(b.color));
      const words = document.createElement('div');
      const n = document.createElement('div');
      n.className = 'n';
      n.textContent = b.name;
      const s = document.createElement('div');
      s.className = 's';
      s.textContent = b.age ? t('turnsAgeToday', { age: b.age }) : t('birthdayToday');
      words.append(n, s);
      p.append(cake('cake'), words);
      hero.append(p);
    }
    box.append(hero);
  }
  /** view: birthdays, one row each: the name, the age they turn, the day. */
  birthdays(box, c, t, lang) {
    const today = this.dayKey(new Date(), c?.timezone);
    const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + DAY).toISOString().slice(0, 10);
    const fmt = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' });
    const coming = (c?.birthdays ?? []).filter((b) => b.date >= today).slice(0, c?.maxItems ?? 10);
    if (coming.length) {
      const ul = document.createElement('ul');
      for (const b of coming) {
        const li = document.createElement('li');
        if (b.date === today) li.className = 'now';
        const bar = document.createElement('span');
        bar.className = 'bar';
        bar.style.background = color(b.color);
        const name = document.createElement('span');
        name.className = 't';
        name.textContent = b.name;
        li.append(bar, name);
        if (b.age) {
          const age = document.createElement('span');
          age.className = 'a';
          age.textContent = t('turnsAge', { age: b.age });
          li.append(age);
        }
        const d = document.createElement('span');
        d.className = 'd';
        d.textContent = b.date === today ? t('today') : b.date === tomorrow ? t('tomorrow') : fmt.format(new Date(`${b.date}T00:00:00Z`));
        li.append(d);
        ul.append(li);
      }
      box.append(ul);
    } else {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = t('noBirthdays');
      box.append(empty);
    }
  }
}
customElements.define('dash-contacts', DashContacts);

// Only a window. The database checks for itself, on every single request, that the person asking is an admin.
import { ICONS, METAL, PATHS } from './art.js';
import { call, person, signIn, signOut, words } from './api.js';
import { badge3d, face } from './badge.js';
import { ask, day, field, h, ROOT } from './dom.js';

const app = document.querySelector('#app'), title = (t = 'Admin') => h('h1', {}, t);
const METRICS = { points: 'points', lessons: 'lessons finished', spoken: 'things said out loud', right: 'right answers', reviews: 'old words remembered', games: 'games played', letters: 'characters practised', stories: 'stories or shows', scenes: 'manga or anime scenes', classes: 'grammar classes', tests: 'big tests passed', days: 'days practised' };
const KINDS = { holiday: 'Holiday', weekly: 'Weekly', monthly: 'Monthly', special: 'Special' }, REPEATS = { never: 'Only once', weekly: 'Every week', monthly: 'Every month', yearly: 'Every year' };
const pick = (list, value) => h('select', {}, Object.entries(list).map(([v, t]) => h('option', { value: v, selected: v === value }, t)));
const same = (list) => Object.fromEntries(list.map((x) => [x, x[0].toUpperCase() + x.slice(1)]));
let tab = 'home', panel, open = 0;

async function start() {
  try {
    const me = await person(); if (!me) return app.replaceChildren(title(), h('div', { class: 'narrow' }, signIn(start, 'For the people who run Koigo.')));
    if (!(await call('am_i_admin'))) return app.replaceChildren(title('This isn’t open to you'), h('p', {}, `${me.email} isn’t an admin.`), h('div', { class: 'row' }, h('a', { class: 'btn', href: ROOT + 'account/' }, 'Go to your account'), h('button', { class: 'btn quiet', onclick: async () => { await signOut(); void start(); } }, 'Sign out')));
    shell(me);
  } catch (e) { app.replaceChildren(title(), h('p', { class: 'note bad', role: 'alert' }, words(e)), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: start }, 'Try again'), h('button', { class: 'btn quiet', onclick: async () => { await signOut(); void start(); } }, 'Sign out'))); }
}
const TABS = { home: ['Overview', home], events: ['Events', () => things('events')], badges: ['Badges', () => things('badges')], reports: ['Reports', reports], people: ['People', people] };
function shell(me) {
  panel = h('div', { role: 'tabpanel', class: 'stack' });
  app.replaceChildren(h('div', { class: 'row' }, title(), h('span', { class: 'soft' }, me.email), h('button', { class: 'btn quiet small', onclick: async () => { await signOut(); void start(); } }, 'Sign out')), h('div', { class: 'tabs', role: 'tablist' }), panel);
  void go(tab);
}
function tabs() { app.querySelector('.tabs').replaceChildren(...Object.entries(TABS).map(([id, [name]]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), onclick: () => go(id) }, name, id === 'reports' && open > 0 && h('i', {}, String(open))))); }
let turn = 0;
async function go(id) {
  tab = id; tabs(); const mine = ++turn; panel.replaceChildren(h('p', { class: 'soft' }, 'Loading…'));
  try { const kids = await TABS[id][1](); if (mine === turn) { panel.replaceChildren(...[kids].flat().filter(Boolean)); tabs(); } } catch (e) { if (mine === turn) panel.replaceChildren(h('p', { class: 'note bad', role: 'alert' }, words(e)), h('div', {}, h('button', { class: 'btn', onclick: () => go(id) }, 'Try again'))); }
}
/** Runs something from a button, and says so when it fails. */
const act = async (b, f) => { b.disabled = true; try { await f(); } catch (e) { b.disabled = false; let n = panel.querySelector('.note.now'); if (!n) panel.prepend((n = h('p', { class: 'note bad now', role: 'alert' }))); n.textContent = words(e); n.scrollIntoView({ block: 'center' }); } };

/* ---------- overview ---------- */
async function home() {
  const x = await call('admin_home'); open = x.reports;
  const tile = (a, b) => h('div', {}, h('dt', {}, a), h('dd', {}, Number(b).toLocaleString('en')));
  return [h('dl', { class: 'facts' }, tile('Accounts', x.people), tile('New in 7 days', x.new_week), tile('Practised in 7 days', x.active_week), tile('Practised in 30 days', x.active_month), tile('Lessons finished', x.lessons), tile('Friendships', x.friendships)),
    x.reports > 0 && h('p', { class: 'note bad' }, x.reports === 1 ? 'One report is waiting. ' : `${x.reports} reports are waiting. `, h('button', { class: 'btn quiet small', onclick: () => go('reports') }, 'Have a look')),
    h('p', { class: 'soft' }, 'Only people with an account are counted. Everyone else uses Koigo without us knowing.'), chart(x.days),
    h('section', { class: 'card stack' }, h('h2', {}, 'What admins did'), x.log.length ? h('table', {}, h('tbody', {}, x.log.map((l) => h('tr', {}, h('td', {}, day(l.at)), h('td', {}, l.did), h('td', {}, l.about), h('td', { class: 'soft' }, l.by ?? ''))))) : h('p', { class: 'soft' }, 'Nothing yet.'))];
}
function chart(days) {
  const max = Math.max(1, ...days.map((d) => d.active)), tip = h('div', { class: 'tip', hidden: true }), short = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  const bars = h('div', { class: 'bars' }, days.map((d, i) => { const b = h('i'); b.style.height = `${(d.active / max) * 100}%`; const show = () => { tip.textContent = `${short(d.day)}: ${d.active} practised, ${d.joined} joined`; tip.style.left = `${Math.min(84, Math.max(16, ((i + 0.5) / days.length) * 100))}%`; tip.hidden = false; }; return h('div', { onpointerenter: show, onpointerleave: () => { tip.hidden = true; }, onclick: show }, b); }));
  return h('section', { class: 'card stack' }, h('h2', {}, 'People who practised, by day'), h('p', { class: 'soft' }, `Most in one day: ${Math.max(...days.map((d) => d.active))}`), h('div', { class: 'chart', role: 'img', 'aria-label': 'Bar chart of people who practised on each of the last 30 days. The table below has the numbers.' }, tip, bars, h('div', { class: 'axis' }, h('span', {}, short(days[0].day)), h('span', {}, 'Today'))),
    h('details', {}, h('summary', {}, 'Show as a table'), h('table', {}, h('thead', {}, h('tr', {}, ['Day', 'Practised', 'Joined'].map((t) => h('th', {}, t)))), h('tbody', {}, days.toReversed().map((d) => h('tr', {}, h('td', {}, day(d.day)), h('td', {}, String(d.active)), h('td', {}, String(d.joined))))))));
}

/* ---------- events and badges ---------- */
let data = { events: [], badges: [] };
async function things(kind) {
  data = await call('admin_content'); const badge = kind === 'badges', list = data[kind];
  const state = (x) => (x.cancelled ? h('span', { class: 'tag warn' }, 'Turned off') : x.published ? h('span', { class: 'tag live' }, 'In the app') : h('span', { class: 'tag' }, 'Draft'));
  const when = (e) => `${day(e.starts_on)} to ${day(e.ends_on)}, ${e.repeats === 'never' ? 'once' : e.every > 1 ? `every ${e.every} ${{ weekly: 'weeks', monthly: 'months', yearly: 'years' }[e.repeats]}` : REPEATS[e.repeats].toLowerCase()}`;
  return [h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => edit(kind, null) }, badge ? 'New badge' : 'New event')),
    h('p', { class: 'soft' }, badge ? 'A badge is drawn from its shape, metal and picture, so a new one needs no artwork.' : 'People get changes the next time they open the app with a connection. It can take a few hours.'),
    h('ul', { class: 'list' }, list.map((x) => { const b = badge ? x : data.badges.find((y) => y.id === x.badge); return h('li', {}, h('div', { class: 'pic' }, b && face(b)), h('div', { class: 'main' }, h('b', {}, x.title), ' ', state(x), h('div', { class: 'soft' }, badge ? `${x.about} Earned by ${x.earned}.` : `${KINDS[x.kind]}. ${when(x)}`)), h('button', { class: 'btn quiet small', onclick: () => edit(kind, x) }, 'Change'), h('button', { class: 'btn quiet small', onclick: () => edit(kind, { ...x, id: '', published: false }, true) }, 'Copy')); }))];
}
/** The database refuses these too, but not in words anybody would want to read. */
function checkDates(e) {
  const days = Math.round((Date.parse(e.ends_on) - Date.parse(e.starts_on)) / 864e5), limit = { weekly: 7 * e.every, monthly: 31 * e.every }[e.repeats] ?? 93;
  if (days < 0) throw new Error('The last day is before the first day.');
  if (days > 92) throw new Error('An event can last 93 days at most.');
  if (days >= limit) throw new Error('This event would start again before it’s over. Make it shorter, or let it come back less often.');
}
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const iso = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function edit(kind, x, copy) {
  const badge = kind === 'badges', fresh = !x || copy, id = h('input', { value: x?.id ?? '', maxLength: 40, pattern: '[a-z0-9\\-]+', required: true, disabled: !fresh, title: 'Small letters, numbers and dashes' });
  const name = h('input', { value: x?.title ?? '', maxLength: 40, required: true, oninput: () => { if (fresh && !id.dataset.own) id.value = slug(name.value); } }); id.addEventListener('input', () => { id.dataset.own = '1'; });
  const jp = h('input', { value: x?.jp ?? '', maxLength: 40, lang: 'ja' }), about = h('textarea', { value: x?.about ?? '', maxLength: badge ? 200 : 400, rows: 3, required: true }), live = h('input', { type: 'checkbox', checked: x?.published ?? false });
  const back = () => go(kind), save = h('button', { class: 'btn' }, fresh ? 'Add it' : 'Save');
  let read, body, remove;
  if (badge) {
    const shape = pick(same(Object.keys(PATHS)), x?.shape ?? 'coin'), metal = pick(same(Object.keys(METAL)), x?.metal ?? 'gold'), art = h('input', { value: x?.art ?? '', maxLength: 20, required: true }), look = h('div', { class: 'row' }), names = h('div', { class: 'row' }, Object.keys(ICONS).filter((k) => !['close', 'next', 'up', 'down', 'back', 'pause', 'play'].includes(k)).map((k) => h('button', { type: 'button', class: 'tag', onclick: () => { art.value = k; draw(); } }, k)));
    const draw = () => look.replaceChildren(badge3d({ shape: shape.value, metal: metal.value, art: art.value }, true)); for (const i of [shape, metal, art]) i.addEventListener('input', draw); draw();
    read = () => ({ shape: shape.value, metal: metal.value, art: art.value.trim() });
    body = [h('div', { class: 'wide' }, look), field('Shape', shape), field('Metal', metal), field('Picture', art, 'one to three Japanese characters, or a name from this list'), h('div', { class: 'wide' }, names)];
    remove = !fresh && (x.earned ? h('p', { class: 'soft' }, 'Somebody has earned this badge, so it can’t be deleted.') : h('button', { type: 'button', class: 'btn danger', onclick: (e) => act(e.currentTarget, async () => { if (await ask('Delete this badge?', `“${x.title}” goes away for good. Badges built into the app keep showing there.`, 'Delete it')) { await call('admin_delete_badge', { p_id: x.id }); await back(); } else e.target.disabled = false; }) }, 'Delete'));
  } else {
    const from = h('input', { type: 'date', required: true, value: x?.starts_on ?? iso() }), to = h('input', { type: 'date', required: true, value: x?.ends_on ?? iso(6) }), type = pick(KINDS, x?.kind ?? 'special'), rep = pick(REPEATS, x?.repeats ?? 'never'), every = h('input', { type: 'number', min: 1, max: 60, value: x?.every ?? 1, required: true }), coins = h('input', { type: 'number', min: 0, max: 500, value: x?.coins ?? 40, required: true }), together = h('input', { type: 'number', min: 1, value: x?.together ?? '' }), off = h('input', { type: 'checkbox', checked: x?.cancelled ?? false }), color = h('input', { type: 'color', value: (x?.color ?? '#F2B233').toLowerCase() });
    const icon = pick(same(Object.keys(ICONS)), x?.icon ?? 'star'), prize = pick({ '': 'No badge', ...Object.fromEntries(data.badges.map((b) => [b.id, b.title + (b.published ? '' : ' (draft)')])) }, x?.badge ?? '');
    const rows = (list, max, make, add) => { const box = h('div'), plus = h('button', { type: 'button', class: 'btn quiet small', onclick: () => { put(); } }, add); const count = () => { plus.hidden = box.children.length >= max; }; const put = (v) => { const r = make(v), l = h('div', { class: 'line' }, r.parts, h('button', { type: 'button', class: 'btn quiet small', 'aria-label': 'Remove this row', onclick: () => { l.remove(); count(); } }, 'Remove')); l.read = r.read; box.append(l); count(); }; list.forEach(put); count(); return { el: h('div', { class: 'stack' }, box, h('div', {}, plus)), read: () => [...box.children].map((l) => l.read()) }; };
    const goals = rows(x?.goals ?? [{ metric: 'points', target: 100 }], 3, (v) => { const a = h('input', { type: 'number', min: 1, max: 100000, required: true, value: v?.target ?? 10, 'aria-label': 'How many' }), b = pick(METRICS, v?.metric ?? 'points'); b.setAttribute('aria-label', 'What counts'); return { parts: [a, b], read: () => ({ metric: b.value, target: Number(a.value) }) }; }, 'Add a goal');
    const lines = rows(x?.lines ?? [], 6, (v) => { const a = h('input', { required: true, value: v?.jp ?? '', placeholder: '桜[さくら]が きれい です。', lang: 'ja', 'aria-label': 'Japanese' }), b = h('input', { required: true, value: v?.en ?? '', placeholder: 'The cherry blossoms are beautiful.', 'aria-label': 'English' }); return { parts: [a, b], read: () => ({ jp: a.value.trim(), en: b.value.trim() }) }; }, 'Add a line');
    read = () => ({ kind: type.value, icon: icon.value, color: color.value, starts_on: from.value, ends_on: to.value, repeats: rep.value, every: Number(every.value), goals: goals.read(), lines: lines.read(), coins: Number(coins.value), badge: prize.value || null, together: together.value ? Number(together.value) : null, cancelled: off.checked });
    body = [field('Type', type), field('First day', from), field('Last day', to, 'counts too'), field('Repeats', rep), field('How often', every, '2 means every second time'), h('div', { class: 'wide' }, h('h3', {}, 'Goals'), h('p', { class: 'hint' }, 'All of them have to be reached.'), goals.el), field('Coins', coins), field('Badge', prize), field('Icon', icon), field('Colour', color), field('Everybody together', together, 'a shared number for the first goal, or empty'),
      h('div', { class: 'wide' }, h('h3', {}, 'Things to say'), h('p', { class: 'hint' }, 'Spaces between words, and the reading of kanji in square brackets.'), lines.el), h('label', { class: 'check wide' }, off, h('span', {}, 'Turned off. This also hides the built-in event with the same id.'))];
    remove = !fresh && h('button', { type: 'button', class: 'btn danger', onclick: (e) => act(e.currentTarget, async () => { if (await ask('Delete this event?', `“${x.title}” is removed from the database. If it’s one of the events built into the app, the built-in version comes back. To hide that too, turn it off instead.`, 'Delete it')) { await call('admin_delete_event', { p_id: x.id }); await back(); } else e.target.disabled = false; }) }, 'Delete');
  }
  turn++;
  panel.replaceChildren(h('h2', {}, fresh ? (badge ? 'New badge' : 'New event') : x.title), h('form', { class: 'card form', onsubmit: (e) => { e.preventDefault(); void act(save, async () => { const row = { id: id.value, title: name.value.trim(), jp: jp.value.trim(), about: about.value.trim(), published: live.checked, ...read() }; if (!badge) checkDates(row); await call(badge ? 'admin_save_badge' : 'admin_save_event', badge ? { p_badge: row, p_new: Boolean(fresh) } : { p_event: row, p_new: Boolean(fresh) }); await back(); }); } },
    field('Title', name), field('Japanese title', jp), field('Id', id, fresh ? 'can’t be changed later' : ''), h('div', { class: 'wide' }, field('About', about)), body, h('label', { class: 'check wide' }, live, h('span', {}, 'Show it in the app')), h('div', { class: 'row wide' }, save, h('button', { type: 'button', class: 'btn quiet', onclick: back }, 'Cancel'), remove)));
  panel.scrollIntoView({ block: 'start' }); if (fresh) name.focus();
}

/* ---------- reports and people ---------- */
let old = false;
async function reports() {
  const list = await call('admin_reports', { p_handled: old }); if (!old) open = list.length;
  return [h('div', { class: 'row' }, h('button', { class: 'btn quiet small', onclick: () => { old = !old; void go('reports'); } }, old ? 'Show open reports' : 'Show closed reports')), list.length ? h('ul', { class: 'list' }, list.map((r) => h('li', {}, h('div', { class: 'main' }, h('b', {}, r.name_then), r.name !== r.name_then && h('span', { class: 'soft' }, r.name ? ` now called ${r.name}` : ' account gone'), h('p', {}, r.reason), h('div', { class: 'soft' }, `${day(r.at)}, from ${r.by ?? 'a deleted account'}. ${r.total > 1 ? `${r.total} reports about this person.` : 'The only report about this person.'}`)),
    r.name && h('button', { class: 'btn quiet small', onclick: () => { find = r.user; at = 0; void go('people'); } }, 'See the person'), h('button', { class: 'btn small', onclick: (e) => act(e.currentTarget, async () => { await call('admin_handle_report', { p_id: r.id, p_handled: !old }); await go('reports'); }) }, old ? 'Open again' : 'Done with it')))) : h('p', { class: 'card' }, old ? 'No closed reports.' : 'No open reports.')];
}
let find = '', at = 0;
async function people() {
  const x = await call('admin_people', { p_find: find, p_page: at }), q = h('input', { type: 'search', value: find, 'aria-label': 'Name or email address', placeholder: 'Name or email address' });
  return [h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); find = q.value; at = 0; void go('people'); } }, h('div', { class: 'main' }, q), h('button', { class: 'btn small' }, 'Search'), find && h('button', { type: 'button', class: 'btn quiet small', onclick: () => { find = ''; at = 0; void go('people'); } }, 'Show everyone')), h('p', { class: 'soft' }, x.total === 1 ? '1 person' : `${x.total} people`),
    h('ul', { class: 'list' }, x.people.map((p) => h('li', {}, h('div', { class: 'main' }, h('b', {}, p.name), ' ', p.admin && h('span', { class: 'tag live' }, 'Admin'), ' ', p.reports > 0 && h('span', { class: 'tag warn' }, p.reports === 1 ? '1 report' : `${p.reports} reports`), h('div', {}, p.email), h('div', { class: 'soft' }, `Joined ${day(p.joined)}. ${p.last ? `Last practised ${day(p.last)}` : 'Hasn’t practised yet'}. ${p.lessons === 1 ? '1 lesson' : `${p.lessons} lessons`}.`)),
      p.name !== 'New friend' && h('button', { class: 'btn quiet small', onclick: (e) => act(e.currentTarget, async () => { if (await ask('Take this name away?', `“${p.name}” becomes “New friend”. They can choose a new name themselves.`, 'Take it away')) { await call('admin_reset_name', { p_user: p.id }); await go('people'); } else e.target.disabled = false; }) }, 'Reset name'),
      !p.admin && h('button', { class: 'btn danger small', onclick: (e) => act(e.currentTarget, async () => { if (await ask(`Delete ${p.name}’s account?`, `${p.email} loses their account, friends and online progress for good. This can’t be undone.`, 'Delete it for good')) { await call('admin_delete_person', { p_user: p.id }); await go('people'); } else e.target.disabled = false; }) }, 'Delete account')))),
    h('div', { class: 'row' }, at > 0 && h('button', { class: 'btn quiet small', onclick: () => { at--; void go('people'); } }, 'Newer'), (at + 1) * 25 < x.total && h('button', { class: 'btn quiet small', onclick: () => { at++; void go('people'); } }, 'Older'))];
}
void start();

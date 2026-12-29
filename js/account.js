import { call, db, person, signIn, signOut, words } from './api.js';
import { ask, day, field, h, ROOT } from './dom.js';

const app = document.querySelector('#app'), title = () => h('h1', {}, 'Your account'), CAST = { koko: 'Koko', yuki: 'Yuki', ren: 'Ren', ume: 'Ume', daichi: 'Daichi', hana: 'Hana', kenji: 'Kenji' };
const out = (note) => app.replaceChildren(title(), note ? h('p', { class: 'note', role: 'status' }, note) : '', signIn(start, 'Sign in with the address you use in the app. We’ll email you a code, there’s no password.'), h('p', { class: 'soft' }, 'No account yet? You make one in the app, under Account.'));
async function start() {
  try {
    const me = await person(); if (!me) return out();
    const { data, error, status } = await db.from('profiles').select('*').eq('id', me.id); if (error) throw Object.assign(error, { status });
    if (!data[0]) { await signOut(); return out('That account no longer exists.'); }
    const admin = await call('am_i_admin').catch(() => false); page(me, data[0], admin);
  } catch (e) { app.replaceChildren(title(), h('p', { class: 'note bad', role: 'alert' }, words(e)), h('div', { class: 'row' }, h('button', { class: 'btn', onclick: start }, 'Try again'), h('button', { class: 'btn quiet', onclick: async () => { await signOut(); out(); } }, 'Sign out'))); }
}
function page(me, p, admin) {
  const note = h('p', { class: 'note', role: 'status', hidden: true }), say = (t, bad) => { note.textContent = t; note.className = 'note' + (bad ? ' bad' : ''); note.hidden = false; };
  const run = async (b, f, ok) => { b.disabled = true; try { await f(); if (ok) say(ok); } catch (e) { say(words(e), true); } finally { b.disabled = false; } };
  const name = h('input', { value: p.name, maxLength: 24, required: true }), share = h('input', { type: 'checkbox', checked: p.sharing }), save = h('button', { class: 'btn' }, 'Save');
  const faces = Object.entries(CAST).map(([id, n]) => h('label', { title: n }, h('input', { type: 'radio', name: 'face', value: id, checked: id === p.avatar, 'aria-label': n }), h('img', { class: 'bg-' + id, src: `${ROOT}img/${id}.svg`, alt: '' })));
  const copy = h('button', { class: 'btn quiet', onclick: () => run(copy, async () => {
    const all = { made: new Date().toISOString(), ...(await call('my_data')) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' })); h('a', { href: url, download: 'koigo-my-data.json' }).click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, 'Your copy is in your downloads.') }, 'Download my data');
  const del = h('button', { class: 'btn danger', onclick: async () => {
    if (!(await ask('Delete your account?', 'This removes your email address, friends and the online copy of your progress for good. What’s saved on your own devices stays there.', 'Delete it for good'))) return;
    await run(del, async () => { await call('delete_account'); await signOut(); out('Your account is deleted.'); });
  } }, 'Delete my account');
  app.replaceChildren(title(), h('div', { class: 'row' }, h('span', {}, 'Signed in as ', h('b', {}, me.email)), h('button', { class: 'btn quiet small', onclick: async () => { await signOut(); out('You’re signed out.'); } }, 'Sign out'), admin && h('a', { class: 'btn small', href: ROOT + 'admin/' }, 'Admin')), note,
    h('dl', { class: 'facts' }, ...[['Lessons', p.lessons], ['Tests', p.tests], ['Points', p.xp.toLocaleString('en')], ['Days', p.days]].map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b))))),
    h('form', { class: 'card stack', onsubmit: (e) => { e.preventDefault(); void run(save, async () => { await call('save_profile', { p_name: name.value, p_avatar: document.querySelector('[name=face]:checked')?.value ?? p.avatar, p_sharing: share.checked }); }, 'Saved. The app shows it the next time it opens.'); } },
      h('h2', {}, 'How friends see you'), field('Name', name), h('div', { class: 'faces', role: 'group', 'aria-label': 'Picture' }, faces), h('label', { class: 'check' }, share, h('span', {}, 'Share my progress with friends')), save),
    h('section', { class: 'card stack' }, h('h2', {}, 'Your data'), h('p', { class: 'soft' }, `You joined on ${day(p.created_at)}. The download has everything we store about you. `, h('a', { href: ROOT + 'privacy/' }, 'More about privacy')), h('div', { class: 'row' }, copy, del)));
}
void start();

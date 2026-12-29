import { badge3d } from './badge.js';
import { h, ROOT } from './dom.js';

// Every clip is fetched and unpacked as soon as the page is there, so a tap is heard at once.
let ctx = null; const clips = new Map();
const load = (id) => { if (!clips.has(id)) clips.set(id, fetch(`${ROOT}sound/${id}.m4a`).then((r) => r.arrayBuffer())); return clips.get(id); };
let playing = null;
async function say(id, el) {
  ctx ??= new AudioContext(); void ctx.resume(); playing?.stop();
  let c = await load(id); if (c instanceof ArrayBuffer) { c = await ctx.decodeAudioData(c.slice(0)); clips.set(id, Promise.resolve(c)); }
  const x = ctx.createBufferSource(); x.buffer = c; x.connect(ctx.destination); el?.classList.add('on'); x.onended = () => { el?.classList.remove('on'); if (playing === x) playing = null; }; playing = x; x.start();
}
for (const b of document.querySelectorAll('[data-say]')) { void load(b.dataset.say).catch(() => clips.delete(b.dataset.say)); b.addEventListener('click', () => void say(b.dataset.say, b).catch(() => {})); }

const PICKS = [
  { jp: 'いただきます。', ro: 'itadakimasu', id: 'itadakimasu', why: 'That’s what you say just before you start eating. It thanks everyone behind the meal, but it isn’t an answer to the waiter.', next: 'Has somebody just done something for you? Then it’s ありがとうございます.' },
  { jp: 'ありがとうございます。', ro: 'arigatou gozaimasu', id: 'arigatou', right: true, why: 'This is the polite “thank you”, right for waiters, shops and anyone you don’t know well.', next: 'With a close friend, a short ありがとう is enough.' },
  { jp: 'おはようございます。', ro: 'ohayou gozaimasu', id: 'ohayou', why: 'That means “good morning”. Both end in ございます, which only makes them polite, so the ending can’t tell you which is which.', next: 'Listen to how it starts: おはよう is morning, ありがとう is thanks.' },
];
const picks = document.querySelector('#picks'), why = document.querySelector('#why'), tries = new Set();
PICKS.forEach((p) => { void load(p.id).catch(() => clips.delete(p.id)); });
const show = () => picks.replaceChildren(...PICKS.map((p) => { const b = h('button', { class: 'pick' + (tries.has(p) ? (p.right ? ' right' : ' wrong') : ''), type: 'button', disabled: tries.has(p) || [...tries].some((x) => x.right), onclick: () => choose(p) }, h('span', {}, h('span', { lang: 'ja' }, p.jp), h('small', {}, p.ro))); return b; }));
function choose(p) {
  tries.add(p); void say(p.id).catch(() => {}); show();
  why.replaceChildren(h('div', { class: 'why' + (p.right ? ' yes' : '') }, h('p', {}, h('b', {}, p.right ? 'That’s it. ' : 'Why not: '), p.why), h('p', {}, h('b', {}, 'Next time: '), p.next),
    p.right ? h('button', { class: 'btn quiet small', type: 'button', onclick: () => { tries.clear(); show(); why.replaceChildren(); } }, 'Start again') : h('p', { class: 'soft' }, 'Have another go.')));
}
show();

document.querySelector('#shelf').append(...[['flower', 'sakura', '桜'], ['shield', 'gold', '竜'], ['star', 'night', '星'], ['coin', 'ruby', '寿'], ['cloud', 'gold', 'mic'], ['hex', 'jade', '鬼']].map(([shape, metal, art]) => badge3d({ shape, metal, art })));

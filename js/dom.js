/** Where the website begins. On GitHub that's a folder, on an address of its own it's the top. */
export const ROOT = new URL('../', import.meta.url).pathname;
/** Makes an element. Text always goes in as text, never as HTML, so a name like <script> is only ever a name. */
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k in e && k !== 'list' && k !== 'form') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined) e.setAttribute(k, v);
  e.append(...kids.flat(9).filter(Boolean));
  return e;
}
export const field = (label, input, hint) => h('label', {}, label, hint && h('small', {}, ' ' + hint), input);
export const day = (x) => (x ? new Date(x.length === 10 ? x + 'T12:00' : x).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'never');
/** Asks before something that can't be undone. */
export function ask(title, text, yes) {
  return new Promise((done) => {
    const d = h('dialog', { 'aria-label': title, onclose: () => { d.remove(); done(d.returnValue === 'yes'); } }, h('div', { class: 'stack' }, h('h3', {}, title), h('p', {}, text), h('div', { class: 'row' }, h('button', { class: 'btn quiet', type: 'button', autofocus: true, onclick: () => d.close('no') }, 'Keep it'), h('button', { class: 'btn danger', type: 'button', onclick: () => d.close('yes') }, yes))));
    document.body.append(d); d.showModal();
  });
}

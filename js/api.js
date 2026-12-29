import { SUPABASE_KEY, SUPABASE_URL } from './config.js';
import { h, field } from './dom.js';

// Nobody may show the account or admin page inside a page of their own, where a click could be tricked out of somebody.
if (window.top !== window.self) { document.body.replaceChildren(); throw new Error('not inside another page'); }

export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'koigo-site', detectSessionInUrl: false } });

/** What went wrong, in words somebody can do something about. */
export function words(e) {
  const code = String(e?.code ?? ''), status = Number(e?.status ?? 0), text = String(e?.message ?? '');
  if (code === 'otp_expired' || code === 'invalid_credentials') return 'That code isn’t right, or it’s too old. Check the newest email, or ask for a new code.';
  if (status === 429 || /rate_limit/.test(code)) return 'Too many tries in a short time. Wait a minute, then try again.';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'That email address doesn’t look right.';
  if (code === 'otp_disabled' || code === 'signup_disabled' || /signups not allowed/i.test(text)) return 'There’s no Koigo account with that address. Accounts are made in the app.';
  if (code === 'PT410' || status === 410) return 'This account was deleted.';
  if (status === 401 || code === '28000' || code === 'PGRST301') return 'Please sign in again.';
  if (code === '42501') return 'Only admins can do that.';
  if (code === 'PGRST202') return 'This part isn’t set up in the database yet.';
  if (status >= 500) return 'The server has a problem right now. Try again in a few minutes.';
  if (/fetch|network/i.test(text)) return 'No connection right now. Try again in a moment.';
  if (code === '23505') return 'That id is already used. Choose another one.';
  if (code === '23514' || code === '22P02' || code === '23502' || code === '22007' || code === '22008') return `Something isn’t filled in the way the database expects: ${text}`;
  return text || 'That didn’t work. Try again in a moment.';
}
export async function call(fn, args = {}) {
  const { data, error, status } = await db.rpc(fn, args);
  if (error) throw Object.assign(new Error(error.message), { code: error.code, status });
  return data;
}
export const person = async () => (await db.auth.getSession()).data.session?.user ?? null;
export const signOut = () => db.auth.signOut({ scope: 'local' });

/** An email address, then the code that arrives there. Only for accounts that already exist. */
export function signIn(done, about) {
  let email = ''; const box = h('div', { class: 'card stack' }), say = (t) => { note.textContent = t; note.hidden = !t; }, note = h('p', { class: 'note bad', role: 'alert', hidden: true });
  const run = async (button, f) => { button.disabled = true; say(''); try { await f(); } catch (e) { say(words(e)); } finally { button.disabled = false; } };
  const send = async () => { const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }); if (error) throw error; };
  function first() {
    const input = h('input', { type: 'email', required: true, autocomplete: 'email', maxLength: 200, value: email }), b = h('button', { class: 'btn' }, 'Email me a code');
    box.replaceChildren(h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); email = input.value.trim().toLowerCase(); void run(b, async () => { await send(); second(); }); } }, h('p', {}, about), field('Email address', input), b), note);
  }
  function second() {
    const input = h('input', { inputMode: 'numeric', autocomplete: 'one-time-code', required: true, maxLength: 12 }), b = h('button', { class: 'btn' }, 'Sign in');
    box.replaceChildren(h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); void run(b, async () => { const { error } = await db.auth.verifyOtp({ email, token: input.value.replace(/\D/g, ''), type: 'email' }); if (error) throw error; done(); }); } },
      h('p', {}, `We sent a code to ${email}. It can take a minute, and sometimes it lands in spam.`), field('Code from the email', input), b, h('button', { class: 'btn quiet small', type: 'button', onclick: () => { say(''); first(); } }, 'Use another address, or send again')), note);
    input.focus();
  }
  first(); return box;
}

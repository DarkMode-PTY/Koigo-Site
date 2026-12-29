# Koigo website

The public pages, the account page and the admin pages. The app itself lives in its own project.

There is nothing to build. GitHub Pages serves the `main` branch as it is, at https://darkmode-pty.github.io/Koigo-Site/, and every push updates it. Switch it on under **Settings, Pages**: deploy from a branch, `main`, `/ (root)`.

Links are relative, so the website also works on an address of its own. Only `404.html` names the folder `/Koigo-Site/`: change it there if the address changes.

| | |
|---|---|
| `index.html`, `accessibility/`, `credits/` | Public pages |
| `privacy/`, `terms/` | Written by `npm run legal` in the app’s project, from the same words the app shows. Change them there, not here. |
| `.well-known/security.txt` | Where to report a security problem. Renew the date in it once a year. |
| `account/` | Change your profile, download your data, delete your account |
| `admin/` | Events, badges, reports and people, for admins |
| `js/config.js` | The Supabase address and publishable key. Both are public. Never put a secret key here. |
| `.nojekyll` | Tells GitHub to serve the files as they are. |

The security rules are in the `Content-Security-Policy` line at the top of every page. If the Supabase address changes, change it there too.

## Admins

The database decides who is an admin, not this website. It needs `supabase/migrations/20261229000002_admin.sql` from the app's project, once, and `20261229000003_privacy.sql` for the download on the account page. Then, in the SQL Editor, for somebody who already has a Koigo account:

```sql
insert into private.admins (user_id) select id from auth.users where email = 'you@example.com';
```

And to take it away again:

```sql
delete from private.admins where user_id = (select id from auth.users where email = 'you@example.com');
```

An admin signs in with a code sent by email, so whoever can read that inbox is an admin too. Protect it with two-step verification.

## Credits

Voices: [VOICEVOX Nemo](https://voicevox.hiroshiba.jp/nemo/). Fonts: Gabarito and Zen Maru Gothic, SIL Open Font License 1.1. `vendor/supabase.js` is supabase-js 2.121.0, MIT.

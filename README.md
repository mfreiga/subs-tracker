# subs.

A small, manual subscription tracker. wanted to have an overwiew of my subscriptions, to know what I pay a month. Not connected to banks or email, you just add what you pay for, which account it's paid from, and see your monthly total.
set it up on cloudflare with a small database and you can access it anytime from any device.

## Features

- Monthly total and per-account breakdown (filter chips)
- "Paid with" field remembers accounts you've used before (type a new one or pick from the list)
- Next payment date rolls forward automatically; payments due within 3 days are highlighted
- Logos fetched automatically from the website (or guessed from the name)
- Click a subscription to edit it, trash icon to delete it
- Synced across devices, protected by a passphrase

## How it works

- `public/`: the site (plain HTML, CSS, JS, no build step)
- `functions/api/`: Cloudflare Pages Functions that load, save and delete subscriptions in a Cloudflare D1 database. `_middleware.js` checks the passphrase and creates the table on first use.

## Deploy on Cloudflare Pages

1. **Create the database:** Cloudflare dashboard → *Storage & Databases → D1 SQL Database* → *Create* → name it `subs`. (No need to create a table, the app does that itself.)
2. **Create the site:** *Workers & Pages → Create → Pages → Connect to Git* → pick this repo.
   - Framework preset: *None*
   - Build command: *(leave empty)*
   - Build output directory: `public`
   - Deploy.
3. **Connect storage and passphrase:** open the project → *Settings*:
   - *Bindings → Add → D1 database*: variable name `DB`, database `subs`.
   - *Variables and Secrets → Add*: type *Secret*, name `PASSPHRASE`, value = your passphrase.
4. **Redeploy** so the settings apply: *Deployments* → latest → *⋯ → Retry deployment*.

Open the site, enter your passphrase once per device, done.

## Run locally

```bash
npx wrangler pages dev public --d1 DB --binding PASSPHRASE=test
```

Then open http://localhost:8788 and unlock with `test`.

---


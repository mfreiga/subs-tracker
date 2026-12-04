# subs.

A small, manual subscription tracker. wanted to have an overwiew of my subscriptions...
Add what you pay for, which account it's paid from, and see your monthly total.

## Features

- Monthly total and per-account breakdown (filter chips)
- "Paid with" field remembers accounts you've used before (type a new one or pick from the list)
- Next payment date rolls forward automatically; payments due within 3 days are highlighted
- Logos fetched automatically from the website (or guessed from the name)
- Click a subscription to edit it, trash icon to delete it
- Synced across devices, protected by a passphrase

## How it works

- `public/`: the site (plain HTML, CSS, JS, no build step)
- `functions/api/subs.js`: a Cloudflare Pages Function that loads and saves the list in Cloudflare KV. It only answers if the request carries the right passphrase.

## Deploy on Cloudflare Pages

1. **Create the storage:** Cloudflare dashboard → *Storage & Databases → KV* → *Create* → name it `subs`.
2. **Create the site:** *Workers & Pages → Create → Pages → Connect to Git* → pick this repo.
   - Framework preset: *None*
   - Build command: *(leave empty)*
   - Build output directory: `public`
   - Deploy.
3. **Connect storage and passphrase:** open the project → *Settings*:
   - *Bindings → Add → KV namespace*: variable name `SUBS`, namespace `subs`.
   - *Variables and Secrets → Add*: type *Secret*, name `PASSPHRASE`, value = your passphrase.
4. **Redeploy** so the settings apply: *Deployments* → latest → *⋯ → Retry deployment*.

Open the site, enter your passphrase once per device, done.

## Run locally

```bash
npx wrangler pages dev public --kv SUBS --binding PASSPHRASE=test
```

Then open http://localhost:8788 and unlock with `test`.

---

Ofc this was with the help of Claude Code

# subs.

A small, manual subscription tracker. Add what you pay for, which account it's paid from, and see your monthly total at a glance.

## Features

- Monthly total and per-account breakdown (filter chips)
- "Paid with" field remembers accounts you've used before (type a new one or pick from the list)
- Next payment date rolls forward automatically; payments due within 3 days are highlighted
- Logos fetched automatically from the website (or guessed from the name)
- Click a subscription to edit it, trash icon to delete it
- Export / import a JSON backup

## Data

Everything is stored in your browser's `localStorage`: no server, no account. Data stays on the device and browser you use, so use **Export backup** to move it or keep it safe.

## Run / deploy

Plain HTML, CSS and JS with no build step.

- Locally: open `index.html` in a browser.
- Netlify / Cloudflare Pages: connect the GitHub repo, leave the build command empty and set the output directory to `/`.

---

Built with the help of [Claude Code](https://claude.com/claude-code).

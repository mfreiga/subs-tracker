// Runs before every /api request: checks the passphrase and makes sure the table exists.
// Needs a D1 binding called DB and a secret called PASSPHRASE.

let ready = false;

export async function onRequest({ request, env, next }) {
  const pass = request.headers.get('X-Passphrase');
  if (!env.PASSPHRASE || pass !== encodeURIComponent(env.PASSPHRASE)) {
    return new Response('Wrong passphrase', { status: 401 });
  }
  if (!ready) {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS subs (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, amount REAL NOT NULL,
        cycle TEXT NOT NULL, next TEXT NOT NULL, method TEXT NOT NULL, site TEXT
      )`
    ).run();
    // Added later: fails harmlessly if the column already exists.
    await env.DB.prepare(`ALTER TABLE subs ADD COLUMN currency TEXT NOT NULL DEFAULT 'EUR'`).run().catch(() => {});
    ready = true;
  }
  return next();
}

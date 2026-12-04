// PUT /api/subs/:id saves one subscription, DELETE /api/subs/:id removes it.
const CYCLES = ['week', 'month', 'quarter', 'year'];
const CURRENCIES = ['EUR', 'USD', 'EGP'];

export async function onRequestPut({ request, env, params }) {
  const s = await request.json().catch(() => null);
  if (!s?.name || !(s.amount >= 0) || !CYCLES.includes(s.cycle) || !s.next || !s.method || !CURRENCIES.includes(s.currency)) {
    return new Response('Invalid subscription', { status: 400 });
  }
  await env.DB.prepare(
    `INSERT INTO subs (id, name, amount, cycle, next, method, site, currency) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
     ON CONFLICT(id) DO UPDATE SET name = ?2, amount = ?3, cycle = ?4, next = ?5, method = ?6, site = ?7, currency = ?8`
  ).bind(params.id, s.name, s.amount, s.cycle, s.next, s.method, s.site || '', s.currency).run();
  return new Response(null, { status: 204 });
}

export async function onRequestDelete({ env, params }) {
  await env.DB.prepare('DELETE FROM subs WHERE id = ?').bind(params.id).run();
  return new Response(null, { status: 204 });
}

// Cloudflare Pages Function: GET loads the list, PUT saves it.
// Needs a KV binding called SUBS and a secret called PASSPHRASE.

export async function onRequest({ request, env }) {
  const pass = request.headers.get('X-Passphrase');
  if (!env.PASSPHRASE || pass !== encodeURIComponent(env.PASSPHRASE)) {
    return new Response('Wrong passphrase', { status: 401 });
  }

  if (request.method === 'GET') {
    const data = (await env.SUBS.get('subs')) || '[]';
    return new Response(data, { headers: { 'Content-Type': 'application/json' } });
  }

  if (request.method === 'PUT') {
    const data = await request.json().catch(() => null);
    if (!Array.isArray(data)) return new Response('Expected a list', { status: 400 });
    await env.SUBS.put('subs', JSON.stringify(data));
    return new Response(null, { status: 204 });
  }

  return new Response('Method not allowed', { status: 405 });
}

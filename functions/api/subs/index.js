// GET /api/subs: the whole list
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM subs').all();
  return Response.json(results);
}

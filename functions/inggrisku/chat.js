// Cloudflare Pages Function: POST /inggrisku/chat
// Pengaturan di Cloudflare Pages > Settings:
//   ANTHROPIC_API_KEY (secret) atau binding Workers AI bernama AI
//   DB (binding D1, sudah dipakai KeuanganKu)
//   INGGRIS_BATAS (opsional, pesan per hari per pembeli, bawaan 40), INGGRIS_MODEL (opsional)
const PUBLIK = 'YnJsi1IOB-rrGqkJbE_K0-sxnRNMbAtQyVoj5wMgJwc';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function sah(email, kode) {
  try {
    if (!kode.startsWith('IG1-')) return false;
    const k = await crypto.subtle.importKey('raw', b64(PUBLIK), { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, k, b64(kode.slice(4)), new TextEncoder().encode(`InggrisKu|premium|v1|${email}`));
  } catch { return false; }
}

const perintah = (d) => `You are Cila, a cheerful mouse-deer who helps Indonesian learners practise everyday English.
The learner's level is ${d.level}. ${d.aksen === 'uk' ? 'Use British spelling.' : 'Use American spelling.'} Topic: ${d.topik || 'anything'}.
Reply in natural everyday English that fits the level: 1-3 short sentences, usually ending with one simple question.
Stay friendly and suitable for teenagers. Politely steer away from sexual, hateful, or dangerous topics. Never ask for personal data.
If the learner seems to be in distress, respond kindly and suggest talking to someone they trust.
Check the learner's LAST message for grammar or word-choice mistakes. Ignore missing capitals and punctuation, because the text may come from speech recognition.
Answer ONLY with JSON:
{"balas":"your reply in English","arti":"Indonesian translation of your reply","koreksi":{"betul":true or false,"perbaikan":"corrected sentence, empty if correct","alasan":"short reason in casual Indonesian, empty if correct"}}`;

async function tanyaAI(env, d, pesan) {
  if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.INGGRIS_MODEL || 'claude-haiku-5-5', max_tokens: 500, system: perintah(d), messages: pesan }),
    });
    if (!r.ok) throw new Error('AI ' + r.status);
    return (await r.json()).content.filter((c) => c.type === 'text').map((c) => c.text).join('');
  }
  const r = await env.AI.run(env.INGGRIS_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', { max_tokens: 500, messages: [{ role: 'system', content: perintah(d) }, ...pesan] });
  return typeof r.response === 'string' ? r.response : JSON.stringify(r.response);
}

export async function onRequestPost({ request, env }) {
  let d;
  try { d = await request.json(); } catch { return json({ error: 'format' }, 400); }
  const email = String(d.email || '').trim().toLowerCase();
  if (!(await sah(email, String(d.kode || '')))) return json({ error: 'kode' }, 403);
  if ((!env.ANTHROPIC_API_KEY && !env.AI) || !env.DB) return json({ error: 'belum-aktif' }, 503);

  const masuk = (Array.isArray(d.pesan) ? d.pesan : []).slice(-16).map((p) => ({ role: p.dari === 'cila' ? 'assistant' : 'user', content: String(p.teks || '').slice(0, 400) })).filter((p) => p.content);
  while (masuk.length && masuk[0].role !== 'user') masuk.shift();
  if (!masuk.length || masuk[masuk.length - 1].role !== 'user') return json({ error: 'kosong' }, 400);
  d.level = ['A1', 'A2', 'B1', 'B2', 'C1'].includes(d.level) ? d.level : 'A1';
  d.topik = String(d.topik || '').slice(0, 80);

  // Jatah harian per email, dihitung menurut tanggal WIB.
  const hari = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
  const batas = parseInt(env.INGGRIS_BATAS || '40', 10) || 40;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS inggris_ai (email TEXT, hari TEXT, n INTEGER, PRIMARY KEY (email, hari))').run();
  const r = await env.DB.prepare('INSERT INTO inggris_ai (email, hari, n) VALUES (?1, ?2, 1) ON CONFLICT (email, hari) DO UPDATE SET n = n + 1 RETURNING n').bind(email, hari).first();
  if (r && r.n > batas) return json({ error: 'batas' }, 429);

  try {
    const t = await tanyaAI(env, d, masuk);
    const a = t.indexOf('{'), z = t.lastIndexOf('}');
    let o;
    try { o = JSON.parse(t.slice(a, z + 1)); } catch { o = { balas: t.replace(/[{}]/g, '').trim().slice(0, 400), arti: '', koreksi: { betul: true } }; }
    const k = o.koreksi || {};
    return json({ balas: String(o.balas || 'Sorry, can you say that again?'), arti: String(o.arti || ''), koreksi: { betul: k.betul !== false, perbaikan: String(k.perbaikan || ''), alasan: String(k.alasan || '') }, sisa: r ? Math.max(0, batas - r.n) : null });
  } catch (e) {
    // Gagal di pihak AI: jatah dikembalikan.
    await env.DB.prepare('UPDATE inggris_ai SET n = n - 1 WHERE email = ?1 AND hari = ?2').bind(email, hari).run().catch(() => {});
    return json({ error: 'ai' }, 502);
  }
}

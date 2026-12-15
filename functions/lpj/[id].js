// Halaman transparansi LPJKu: kelolakeuanganku.my.id/lpj/<id>
// Data diunggah aplikasi LPJKu ke D1 (tabel lpj_pages). Foto nota tidak ikut diunggah.

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const rp = (v) => 'Rp ' + Math.round(num(v)).toLocaleString('id-ID');
const img = (b64) => {
  b64 = String(b64 || '');
  if (!b64 || b64.length > 120000 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return '';
  const mime = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('UklG') ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${b64}`;
};
const tgl = (iso) => {
  if (!iso) return '';
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00+07:00');
  return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
};

function page(title, desc, body) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta name="robots" content="noindex"><meta name="theme-color" content="#1E3A8A">
<style>
*{box-sizing:border-box}body{margin:0;background:#F3F6FB;color:#0F172A;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.45}
.top{background:#1E3A8A;color:#fff;padding:22px 18px 70px}.w{max-width:620px;margin:0 auto}
.org{display:flex;gap:12px;align-items:center}.org img{width:46px;height:46px;border-radius:12px;background:#fff;object-fit:contain}
.org b{display:block;font-size:16px}.org span{font-size:13px;opacity:.8}
h1{font-size:23px;margin:16px 0 4px;line-height:1.2}.meta{font-size:13.5px;opacity:.85}
.badge{display:inline-block;margin-top:10px;font-size:12px;font-weight:700;padding:4px 10px;border-radius:99px;background:rgba(255,255,255,.18)}
.main{margin-top:-52px;padding:0 14px 40px}
.card{background:#fff;border-radius:18px;padding:16px;margin-bottom:12px;box-shadow:0 2px 10px rgba(15,23,42,.06)}
.big{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center}.big small{display:block;font-size:12px;color:#64748B}.big b{font-size:16px}
.in{color:#15803D}.out{color:#C2410C}
h2{font-size:15px;margin:0 0 10px}
.row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #EEF2F7;font-size:14px}.row:first-of-type{border-top:0}
.row span small{display:block;color:#64748B;font-size:12px}
.bar{height:8px;background:#E2E8F0;border-radius:9px;margin-top:5px;overflow:hidden}.bar i{display:block;height:8px;background:#1E3A8A;border-radius:9px}
.bar i.over{background:#DC2626}
.prog{margin-top:12px}.prog .bar{height:10px}
.foot{text-align:center;color:#64748B;font-size:12.5px;margin-top:20px}.foot a{color:#1E3A8A;font-weight:700;text-decoration:none}
details summary{cursor:pointer;font-weight:700;color:#1E3A8A;font-size:14px;margin-top:6px}
</style></head><body>${body}</body></html>`;
}

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  const db = env.DB;
  const r = db && id ? await db.prepare('SELECT data, updated FROM lpj_pages WHERE id = ?').bind(id).first() : null;
  if (!r) {
    return new Response(
      page('Laporan tidak ditemukan', '', `<div class="top"><div class="w"><h1>Laporan tidak ditemukan</h1><div class="meta">Link mungkin sudah dihapus oleh panitia.</div></div></div>`),
      { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } },
    );
  }
  let d = {};
  try { d = JSON.parse(r.data) || {}; } catch (_) {}
  const logo = img(d.logo);
  const target = num(d.target);
  const income = num(d.income);
  const posts = Array.isArray(d.posts) ? d.posts : [];
  const sources = Array.isArray(d.sources) ? d.sources : [];
  const ins = Array.isArray(d.in) ? d.in : [];
  const outs = Array.isArray(d.out) ? d.out : [];
  const meta = [d.date, d.place].filter(Boolean).map(esc).join(' · ');
  const people = [d.leader && 'Ketua: ' + esc(d.leader), d.treasurer && 'Bendahara: ' + esc(d.treasurer)].filter(Boolean).join(' · ');
  const list = (rows, max) => {
    const a = rows.slice(0, max).join('');
    const b = rows.slice(max).join('');
    return a + (b ? `<details><summary>Tampilkan ${rows.length - max} lainnya</summary>${b}</details>` : '');
  };
  const body = `
<div class="top"><div class="w">
  <div class="org">${logo ? `<img src="${logo}" alt="">` : ''}<div><b>${esc(d.org)}</b><span>${esc(d.address)}</span></div></div>
  <h1>${esc(d.name)}</h1><div class="meta">${meta}</div>${people ? `<div class="meta">${people}</div>` : ''}
  <span class="badge">${d.done ? 'Kegiatan selesai · laporan akhir' : 'Kegiatan berjalan · diperbarui ' + esc(tgl(d.updated))}</span>
</div></div>
<div class="main"><div class="w">
  <div class="card">
    <div class="big"><div><small>Pemasukan</small><b class="in">${rp(income)}</b></div><div><small>Pengeluaran</small><b class="out">${rp(d.expense)}</b></div><div><small>Saldo</small><b>${rp(d.balance)}</b></div></div>
    ${target > 0 ? `<div class="prog"><div class="row" style="border:0;padding:0"><span>Terkumpul dari target ${rp(target)}</span><b>${Math.round((income / target) * 100)}%</b></div><div class="bar"><i style="width:${Math.min(100, (income / target) * 100)}%"></i></div></div>` : ''}
    ${num(d.donors) > 0 ? `<div class="meta" style="color:#64748B;margin-top:10px;font-size:13px">${num(d.donors)} donatur / penyumbang · terima kasih 🙏</div>` : ''}
  </div>
  ${sources.length ? `<div class="card"><h2>Sumber dana</h2>${sources.map((x) => `<div class="row"><span>${esc(x.name)}</span><b class="in">${rp(x.amount)}</b></div>`).join('')}</div>` : ''}
  ${posts.length ? `<div class="card"><h2>Penggunaan dana per pos</h2>${posts.map((x) => {
    const b = num(x.budget), u = num(x.used), pct = b > 0 ? Math.min(100, (u / b) * 100) : 100;
    return `<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span>${esc(x.name)}</span><b>${rp(u)}</b></div>${b > 0 ? `<div class="bar"><i class="${u > b ? 'over' : ''}" style="width:${pct}%"></i></div><small style="color:#64748B;font-size:12px">Anggaran ${rp(b)}${u > b ? ' · melebihi ' + rp(u - b) : ''}</small>` : ''}</div>`;
  }).join('')}</div>` : ''}
  ${ins.length ? `<div class="card"><h2>Pemasukan (${ins.length})</h2>${list(ins.map((x) => `<div class="row"><span>${esc(x.n || '-')}<small>${esc(tgl(x.d))} · ${esc(x.s)}</small></span><b class="in">${rp(x.a)}</b></div>`), 15)}</div>` : ''}
  ${outs.length ? `<div class="card"><h2>Pengeluaran (${outs.length})</h2>${list(outs.map((x) => `<div class="row"><span>${esc(x.x || '-')}<small>${esc(tgl(x.d))}${x.p ? ' · ' + esc(x.p) : ''}${x.k ? ' · ' + esc(x.k) : ''}${x.r ? ' · ada nota' : ''}</small></span><b class="out">${rp(x.a)}</b></div>`), 15)}</div>` : ''}
  <div class="foot">Laporan ini dibuat dan diperbarui oleh panitia dengan <a href="/lpjku/">LPJKu</a>.<br>© PT Adhyra Digital Technology</div>
</div></div>`;
  const title = `${d.name || 'Laporan kegiatan'} — ${d.org || 'LPJKu'}`;
  return new Response(page(title, `Pemasukan ${rp(income)}, pengeluaran ${rp(d.expense)}, saldo ${rp(d.balance)}.`, body), {
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=60' },
  });
}

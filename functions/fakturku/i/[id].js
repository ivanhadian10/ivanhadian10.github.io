// Halaman tagihan online FakturKu: kelolakeuanganku.my.id/fakturku/i/<id>
// Data diambil dari D1 (tabel shares) yang diunggah aplikasi FakturKu (fitur Premium).

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const rp = (v) => 'Rp ' + Math.round(num(v)).toLocaleString('id-ID');
const plain = (v) => Math.round(num(v)).toLocaleString('id-ID');
const qty = (v) => num(v).toLocaleString('id-ID', { maximumFractionDigits: 2 });
const img = (b64) => {
  b64 = String(b64 || '');
  if (!b64 || b64.length > 120000 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return '';
  const mime = b64.startsWith('/9j/') ? 'image/jpeg' : b64.startsWith('R0lG') ? 'image/gif' : b64.startsWith('UklG') ? 'image/webp' : 'image/png';
  return `data:${mime};base64,${b64}`;
};

const L = {
  id: {
    inv: 'Invoice', pnw: 'Penawaran harga', po: 'Purchase Order', sj: 'Surat Jalan', kw: 'Kwitansi', nota: 'Nota',
    to: 'Untuk', due: 'Jatuh tempo', valid: 'Berlaku sampai', date: 'Tanggal', left: 'hari lagi', late: 'lewat', days: 'hari',
    remaining: 'Sisa tagihan', total: 'Total', received: 'Diterima', subtotal: 'Subtotal', disc: 'Diskon', pph: 'PPh 23 (2%)',
    ship: 'Ongkos kirim', dp: 'Uang muka / DP', paid: 'Sudah dibayar', pay: 'Cara bayar', transfer: 'Transfer', an: 'a.n.',
    copy: 'Salin', copied: 'Tersalin', qris: 'Scan QRIS dari aplikasi bank atau e-wallet.', confirm: 'Konfirmasi sudah bayar',
    print: 'Cetak / simpan PDF', terms: 'Jadwal pembayaran', done: 'Lunas', notes: 'Catatan', items: 'Rincian',
    notfound: 'Tagihan tidak ditemukan', notfoundSub: 'Link mungkin sudah dihapus oleh pengirim.',
    made: 'Dibuat dengan FakturKu', confirmMsg: (n, v) => `Halo, saya sudah membayar ${n} sebesar ${v}. Berikut bukti transfernya.`,
  },
  en: {
    inv: 'Invoice', pnw: 'Quotation', po: 'Purchase Order', sj: 'Delivery Order', kw: 'Receipt', nota: 'Sales receipt',
    to: 'To', due: 'Due date', valid: 'Valid until', date: 'Date', left: 'days left', late: 'overdue', days: 'days',
    remaining: 'Balance due', total: 'Total', received: 'Received', subtotal: 'Subtotal', disc: 'Discount', pph: 'Withholding tax 23 (2%)',
    ship: 'Shipping', dp: 'Down payment', paid: 'Paid', pay: 'How to pay', transfer: 'Bank transfer', an: 'name:',
    copy: 'Copy', copied: 'Copied', qris: 'Scan the QRIS code with your banking or e-wallet app.', confirm: 'I have paid',
    print: 'Print / save PDF', terms: 'Payment schedule', done: 'Paid', notes: 'Notes', items: 'Details',
    notfound: 'Invoice not found', notfoundSub: 'The link may have been removed by the sender.',
    made: 'Made with FakturKu', confirmMsg: (n, v) => `Hello, I have paid ${n} of ${v}. Here is the transfer receipt.`,
  },
};

const fmtDate = (iso, lang) => {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00+07:00');
  if (isNaN(d)) return '';
  return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
};

function page({ title, desc, color, body }) {
  return `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${color}">
<style>
:root{--c:${color}}
*{box-sizing:border-box}body{margin:0;background:#F5F7FB;color:#0F172A;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.45}
.top{background:var(--c);color:#fff;padding:20px 18px 62px}
.w{max-width:560px;margin:0 auto}
.biz{display:flex;gap:12px;align-items:center}
.logo{width:46px;height:46px;border-radius:12px;background:#fff;object-fit:contain;flex:none}
.ini{width:46px;height:46px;border-radius:12px;background:#fff;color:var(--c);display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}
.biz b{display:block;font-size:17px}.biz small{color:rgba(255,255,255,.85)}
.card{background:#fff;border-radius:18px;padding:16px;margin:12px 14px 0;box-shadow:0 6px 20px rgba(15,23,42,.06)}
.first{margin-top:-46px}
.row{display:flex;justify-content:space-between;gap:12px}
.muted{color:#475569;font-size:13px}
.big{font-size:32px;font-weight:800;letter-spacing:-.5px;margin:2px 0}
.chip{font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}
.warn{color:#B91C1C;font-weight:600;font-size:13px}
hr{border:0;border-top:1px solid #E2E8F0;margin:12px 0}
.item{padding:7px 0;border-bottom:1px solid #F1F5F9}.item:last-child{border-bottom:0}
.item small{color:#64748B}
.tot{display:flex;justify-content:space-between;font-size:14px;padding:2px 0;color:#334155}
.tot.b{font-weight:800;color:#0F172A;font-size:16px;border-top:2px solid #0F172A;margin-top:6px;padding-top:8px}
.bank{display:flex;align-items:center;gap:10px;background:#F1F5F9;border-radius:12px;padding:10px 12px}
.bank b{font-size:18px;letter-spacing:.5px}
button,.btn{font:inherit;cursor:pointer}
.copy{border:1px solid var(--c);color:var(--c);background:#fff;border-radius:18px;padding:7px 14px;font-weight:700}
.qris{width:200px;max-width:100%;border-radius:10px;border:1px solid #CBD5E1;display:block;margin:10px auto 4px}
.btn{display:flex;align-items:center;justify-content:center;height:50px;border-radius:25px;font-weight:700;text-decoration:none;margin:10px 14px 0;border:0}
.wa{background:#16A34A;color:#fff}.pr{background:#fff;color:#0F172A;border:1px solid #CBD5E1}
.term{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #F1F5F9}
.dot{width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex:none}
footer{text-align:center;color:#64748B;font-size:12px;padding:18px}
footer a{color:#64748B}
@media print{.top{padding-bottom:20px}.first{margin-top:12px}.btn,.copy,footer a{display:none}body{background:#fff}.card{box-shadow:none;border:1px solid #E2E8F0}}
</style></head><body>${body}
<script>
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
  var t=b.getAttribute('data-copy');var done=function(){var o=b.textContent;b.textContent=b.getAttribute('data-ok');setTimeout(function(){b.textContent=o},1500)};
  if(navigator.clipboard){navigator.clipboard.writeText(t).then(done,done)}else{var i=document.createElement('textarea');i.value=t;document.body.appendChild(i);i.select();try{document.execCommand('copy')}catch(e){}i.remove();done()}
})});
var p=document.getElementById('print');if(p)p.addEventListener('click',function(){window.print()});
</script></body></html>`;
}

function notFound(lang = 'id') {
  const t = L[lang] || L.id;
  return new Response(
    page({
      title: t.notfound,
      desc: t.notfoundSub,
      color: '#1D4ED8',
      body: `<div class="top"><div class="w"><b style="font-size:18px">FakturKu</b></div></div>
<div class="w"><div class="card first"><b style="font-size:18px">${esc(t.notfound)}</b><p class="muted">${esc(t.notfoundSub)}</p></div></div>
<footer><a href="/fakturku/">${esc(t.made)}</a></footer>`,
    }),
    { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } }
  );
}

export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  const db = env.DB;
  if (!db || !/^[A-Za-z0-9]{6,20}$/.test(id)) return notFound();
  let row = null;
  try {
    row = await db.prepare('SELECT data FROM shares WHERE id = ?').bind(id).first();
  } catch (_) {}
  if (!row) return notFound();
  await db.prepare('UPDATE shares SET views = views + 1 WHERE id = ?').bind(id).run().catch(() => {});

  let j;
  try {
    j = JSON.parse(row.data);
  } catch (_) {
    return notFound();
  }
  const lang = j.lang === 'en' ? 'en' : 'id';
  const t = L[lang];
  const biz = j.biz || {};
  const d = j.doc || {};
  const color = /^#[0-9a-fA-F]{6}$/.test(biz.color || '') ? biz.color : '#1D4ED8';
  const type = ['inv', 'pnw', 'po', 'sj', 'kw', 'nota'].includes(d.type) ? d.type : 'inv';
  const kind = t[type];
  // Nota yang belum lunas (bon) ditampilkan seperti invoice; nota lunas seperti bukti belanja.
  const isInv = type === 'inv' || (type === 'nota' && d.status !== 'Lunas'), isKw = type === 'kw';
  const amount = isInv ? num(d.remaining) : num(d.total);
  const logo = img(biz.logo);
  const qris = img(biz.qris);
  const initials = esc(String(biz.initials || biz.name || '?').slice(0, 3));

  // Status & jatuh tempo
  const st = String(d.status || '');
  const stColor =
    st === 'Lunas' ? 'background:#DCFCE7;color:#166534' : st === 'Jatuh tempo' ? 'background:#FEE2E2;color:#991B1B' : st === 'Dibayar sebagian' ? 'background:#E0E7FF;color:#3730A3' : 'background:#FEF3C7;color:#92400E';
  let dueLine = '';
  if (d.due && !isKw && st !== 'Lunas') {
    const days = Math.round((new Date(d.due + 'T00:00:00+07:00') - new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00+07:00')) / 864e5);
    const lbl = type === 'pnw' ? t.valid : t.due;
    const rel = days > 0 ? ` · ${days} ${t.left}` : days < 0 ? ` · ${t.late} ${-days} ${t.days}` : '';
    dueLine = `<div class="warn"${days > 0 ? ' style="color:#B45309"' : ''}>${esc(lbl)} ${esc(fmtDate(d.due, lang))}${esc(rel)}</div>`;
  }

  const items = Array.isArray(d.items) ? d.items.slice(0, 200) : [];
  const itemsHtml = items
    .map(
      (i) => `<div class="item"><div class="row"><span><b>${esc(i.name)}</b>${i.desc ? `<br><small>${esc(i.desc)}</small>` : ''}<br><small>${esc(qty(i.qty))} ${esc(i.unit)}${type !== 'sj' ? ` × ${esc(plain(i.price))}` : ''}</small></span>${type !== 'sj' ? `<b style="white-space:nowrap">${esc(plain(i.amount))}</b>` : ''}</div></div>`
    )
    .join('');
  const tot = (k, v, neg) => (num(v) ? `<div class="tot"><span>${esc(k)}</span><span>${neg ? '− ' : ''}${esc(rp(v))}</span></div>` : '');
  const totals =
    type === 'sj' || isKw
      ? ''
      : `<hr>${tot(t.subtotal, d.subtotal)}${tot(t.disc, d.discount, true)}${tot(d.ppnLabel || 'PPN', d.ppn)}${tot(t.pph, d.pph23, true)}${tot(t.ship, d.shipping)}${tot(t.dp, d.dp, true)}<div class="tot b"><span>${esc(t.total)}</span><span>${esc(rp(isInv ? d.due_amount : d.total))}</span></div>${isInv && num(d.paid) ? tot(t.paid, d.paid, true) : ''}`;

  const terms = Array.isArray(d.terms) ? d.terms : [];
  const termsHtml = terms.length
    ? `<div class="card"><b>${esc(t.terms)}</b>${terms
        .map(
          (x, i) => `<div class="term"><div class="dot" style="${x.done ? 'background:#16A34A;color:#fff' : 'border:2px solid #CBD5E1;color:#475569'}">${x.done ? '✓' : i + 1}</div><div style="flex:1"><b>${esc(x.name)}${num(x.pct) ? ` · ${esc(qty(x.pct))}%` : ''}</b><br><small class="muted">${x.done ? esc(t.done) : x.due ? esc(fmtDate(x.due, lang)) : ''}</small></div><b>${esc(plain(x.value))}</b></div>`
        )
        .join('')}</div>`
    : '';

  const bankAcc = String(biz.bankAcc || '').trim();
  const payHtml =
    (isInv || type === 'pnw') && st !== 'Lunas' && (bankAcc || qris)
      ? `<div class="card"><b>${esc(t.pay)}</b>${
          bankAcc
            ? `<div class="bank" style="margin-top:10px"><div style="flex:1"><div class="muted">${esc(t.transfer)} ${esc(biz.bankName)} · ${esc(t.an)} ${esc(biz.bankHolder || biz.name)}</div><b>${esc(bankAcc)}</b></div><button class="copy" data-copy="${esc(bankAcc.replace(/\s/g, ''))}" data-ok="${esc(t.copied)}">${esc(t.copy)}</button></div>`
            : ''
        }${qris ? `<img class="qris" src="${qris}" alt="QRIS"><div class="muted" style="text-align:center">${esc(t.qris)}</div>` : ''}</div>`
      : '';

  const wa = String(biz.wa || '').replace(/\D/g, '');
  const waHtml =
    isInv && st !== 'Lunas' && wa.length >= 9
      ? `<a class="btn wa" href="https://wa.me/${wa}?text=${encodeURIComponent(t.confirmMsg(`${kind} ${d.number || ''}`, rp(amount)))}">${esc(t.confirm)}</a>`
      : '';

  const notes = d.notes ? `<div class="card"><b>${esc(t.notes)}</b><div class="muted" style="white-space:pre-line;margin-top:4px">${esc(d.notes)}</div></div>` : '';

  const body = `<div class="top"><div class="w"><div class="biz">${logo ? `<img class="logo" src="${logo}" alt="">` : `<div class="ini">${initials}</div>`}<div><b>${esc(biz.name)}</b><small>${esc([biz.address, biz.phone].filter(Boolean).join(' · '))}</small></div></div></div></div>
<div class="w">
<div class="card first">
<div class="row" style="align-items:center"><div class="muted">${esc(kind)} ${esc(d.number)}</div>${st ? `<span class="chip" style="${stColor}">${esc(st)}</span>` : ''}</div>
<div class="muted" style="margin-top:6px">${esc(t.to)} ${esc(d.to || '-')}</div>
${type === 'sj' ? '' : `<div class="big">${esc(rp(isInv ? d.remaining : d.total))}</div>`}
${isInv ? `<div class="muted">${esc(t.remaining)}</div>` : isKw ? `<div class="muted">${esc(t.received)} ${esc(fmtDate(d.date, lang))}</div>` : `<div class="muted">${esc(t.date)} ${esc(fmtDate(d.date, lang))}</div>`}
${dueLine}
${isKw ? (d.payFor ? `<hr><div>${esc(d.payFor)}</div>` : '') : `<hr><b>${esc(t.items)}</b>${itemsHtml}${totals}`}
</div>
${termsHtml}${payHtml}${notes}
${waHtml}
<button class="btn pr" id="print" style="width:calc(100% - 28px)">${esc(t.print)}</button>
</div>
<footer><a href="/fakturku/">${esc(t.made)}</a></footer>`;

  return new Response(
    page({
      title: `${kind} ${d.number || ''} – ${biz.name || ''}`,
      desc: `${isInv ? t.remaining : t.total} ${rp(amount)}${d.due ? ` · ${type === 'pnw' ? t.valid : t.due} ${fmtDate(d.due, lang)}` : ''}`,
      color,
      body,
    }),
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }
  );
}

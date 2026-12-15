// API KeuanganKu di Cloudflare Pages Functions (database: D1, binding bernama DB).
// Rahasia ADMIN_TOKEN diatur di Cloudflare: Pages > kelolakeuanganku > Settings > Variables and Secrets.
//
//   GET  /api/config   (publik)  harga, keterangan, WhatsApp admin, link toko
//   POST /api/config   (admin)   ubah pengaturan di atas
//   GET  /api/dl       (publik)  hitung unduhan lalu arahkan ke file APK (?app=fk FakturKu, ?app=ks KasirKu, ?app=sk StokKu, ?app=hp HPPKu, ?app=ak AkuntansiKu)
//   POST /api/dl       (publik)  hitung unduhan saja (dipanggil tombol download)
//   GET  /api/stats    (admin)   jumlah unduhan & penjualan
//   GET  /api/orders   (admin)   riwayat kode Premium (?q=cari email)
//   POST /api/orders   (admin)   simpan kode Premium yang dibuat
//   DELETE /api/orders?id= (admin) hapus kode dari riwayat (mis. kode uji coba)
//   POST /api/toko/order (toko, header X-Toko-Secret) catat kode Premium dari pembelian otomatis
//   GET  /api/report   (admin)   data laporan Excel (?from=&to=)
//   POST /api/login    (publik)  {password, otp} -> sesi admin (maks 5x salah, lalu dikunci 15 menit)
//   POST /api/logout   (admin)   keluar (?all=1 = keluar di semua perangkat)
//   GET/POST /api/2fa, /api/2fa/setup, /api/2fa/enable, /api/2fa/disable  (admin) kode OTP authenticator
//   GET  /api/ping     (admin)   cek login & database
//   GET/POST /api/trial (publik) status / mulai uji coba Premium ({email}, ?app=kk KeuanganKu, ?app=ks KasirKu)
//   GET  /api/trials   (admin)   daftar pengguna uji coba (?app=kk KeuanganKu, ?app=ks KasirKu)
//   GET|POST|DELETE /api/lpj  halaman transparansi LPJKu (dibuka publik di /lpj/<id>)
//   POST /api/tanya    (Premium KeuanganKu) Asisten AI di mode Chat
//   POST /api/ringkas  (Premium TugasKu) ringkas transkrip rapat dengan AI (ANTHROPIC_API_KEY atau binding AI)
//   GET  /api/share?id= (publik) data tagihan online; POST (Premium/uji coba) simpan; DELETE hapus

const DEF = {
  harga: 'Rp50.000',
  keterangan_harga: 'sekali bayar, berlaku selamanya',
  whatsapp_admin: '6285882712202',
  link_toko: '',
  // FakturKu (aplikasi invoice) - harga diatur terpisah
  fk_harga: 'Rp99.000',
  fk_keterangan_harga: 'sekali bayar, berlaku selamanya',
  fk_link_toko: '',
  // Lama uji coba Premium FakturKu (hari). 0 = uji coba dimatikan.
  fk_trial_hari: '7',
  // Lama uji coba Premium KeuanganKu (hari). 0 = uji coba dimatikan.
  kk_trial_hari: '7',
  // KasirKu (aplikasi kasir UMKM)
  ks_harga: 'Rp99.000',
  ks_keterangan_harga: 'sekali bayar, berlaku selamanya',
  ks_link_toko: '',
  ks_trial_hari: '7',
  // StokKu (stok barang) — uji coba dihitung di aplikasi sejak pertama dibuka
  sk_harga: 'Rp99.000',
  sk_keterangan_harga: 'sekali bayar, berlaku selamanya',
  sk_link_toko: '',
  sk_trial_hari: '7',
  // HPPKu (kalkulator HPP) — uji coba dihitung di aplikasi sejak pertama dibuka
  hp_harga: 'Rp99.000',
  hp_keterangan_harga: 'sekali bayar, berlaku selamanya',
  hp_link_toko: '',
  hp_trial_hari: '7',
  // AkuntansiKu (pembukuan perusahaan) — uji coba dihitung di aplikasi sejak pertama dibuka
  ak_harga: 'Rp149.000',
  ak_keterangan_harga: 'sekali bayar, berlaku selamanya',
  ak_link_toko: '',
  ak_trial_hari: '7',
  // AsetKu (manajemen aset) — uji coba dihitung di aplikasi sejak pertama dibuka
  as_harga: 'Rp99.000',
  as_keterangan_harga: 'sekali bayar, berlaku selamanya',
  as_link_toko: '',
  as_trial_hari: '7',
  // TabunganKu (tabungan sekolah/warga/umroh) — uji coba dihitung di aplikasi sejak pertama dibuka
  tb_harga: 'Rp99.000',
  tb_keterangan_harga: 'sekali bayar, berlaku selamanya',
  tb_link_toko: '',
  tb_trial_hari: '7',
  // UtangKu (utang piutang & kasbon) — uji coba dihitung di aplikasi sejak pertama dibuka
  ut_harga: 'Rp99.000',
  ut_keterangan_harga: 'sekali bayar, berlaku selamanya',
  ut_link_toko: '',
  ut_trial_hari: '7',
  // TugasKu (tugas, proyek & notulen rapat) — uji coba dihitung di aplikasi sejak pertama dibuka
  tk_harga: 'Rp99.000',
  tk_keterangan_harga: 'sekali bayar, berlaku selamanya',
  tk_link_toko: '',
  tk_trial_hari: '7',
  // LPJKu (laporan dana & LPJ kegiatan) — uji coba dihitung di aplikasi
  lp_harga: 'Rp79.000',
  lp_keterangan_harga: 'sekali bayar, berlaku selamanya',
  lp_link_toko: '',
  lp_trial_hari: '7',
  // TagihanKu (pengingat tagihan & cicilan) — uji coba dihitung di aplikasi
  tg_harga: 'Rp79.000',
  tg_keterangan_harga: 'sekali bayar, berlaku selamanya',
  tg_link_toko: '',
  tg_trial_hari: '7',
};
const KEYS = Object.keys(DEF);
const APK = '/download/KeuanganKu.apk';
const APK_FK = '/fakturku/download/FakturKu.apk';
// KasirKu & StokKu > 25 MB (batas Cloudflare Pages), jadi disajikan dari GitHub Releases repo situs.
const RILIS = 'https://github.com/ivanhadian10/ivanhadian10.github.io/releases/download';
const APK_KS = RILIS + '/kasirku/KasirKu.apk';
const APK_SK = RILIS + '/stokku/StokKu.apk';
const APK_HP = RILIS + '/hppku/HPPKu.apk';
const APK_AK = RILIS + '/akuntansiku/AkuntansiKu.apk';
const APK_AS = RILIS + '/asetku/AsetKu.apk';
const APK_TB = RILIS + '/tabunganku/TabunganKu.apk';
const APK_UT = RILIS + '/utangku/UtangKu.apk';
const APK_TK = '/tugasku/download/TugasKu.apk';
const APK_LP = '/lpjku/download/LPJKu.apk';
const APK_TG = RILIS + '/tagihanku/TagihanKu.apk';
// Awalan kode Premium per aplikasi.
const PRODUK = { 'KK1-': 'keuanganku', 'FK1-': 'fakturku', 'KS1-': 'kasirku', 'SK1-': 'stokku', 'HP1-': 'hppku', 'AK1-': 'akuntansiku', 'AS1-': 'asetku', 'TB1-': 'tabunganku', 'UT1-': 'utangku', 'TK1-': 'tugasku', 'LP1-': 'lpjku', 'TG1-': 'tagihanku' };
const produkOf = (code) => PRODUK[String(code || '').slice(0, 4)] || '';

const json = (d, status = 200, extra = {}) =>
  new Response(JSON.stringify(d), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': 'no-store',
      ...extra,
    },
  });

// Tanggal hari ini di WIB (UTC+7).
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

let ready = false;
async function setup(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_fk (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_ks (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_sk (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_hp (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_ak (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_as (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_tb (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_ut (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_tk (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_lp (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS downloads_tg (day TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS lpj_pages (id TEXT PRIMARY KEY, email TEXT, created INTEGER, updated INTEGER, data TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS ringkas_usage (email TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (email, day))'),
    db.prepare('CREATE TABLE IF NOT EXISTS tanya_usage (email TEXT NOT NULL, day TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (email, day))'),
    db.prepare('CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, expires INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS fails (ip TEXT PRIMARY KEY, n INTEGER, until INTEGER)'),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, created TEXT, email TEXT, ' +
        'code TEXT, harga TEXT, catatan TEXT, sumber TEXT)'
    ),
    db.prepare('CREATE TABLE IF NOT EXISTS trials (email TEXT PRIMARY KEY, started INTEGER, ends INTEGER, days INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS trials_kk (email TEXT PRIMARY KEY, started INTEGER, ends INTEGER, days INTEGER)'),
    db.prepare('CREATE TABLE IF NOT EXISTS trials_ks (email TEXT PRIMARY KEY, started INTEGER, ends INTEGER, days INTEGER)'),
    db.prepare(
      'CREATE TABLE IF NOT EXISTS shares (id TEXT PRIMARY KEY, email TEXT, created INTEGER, updated INTEGER, ' +
        'views INTEGER NOT NULL DEFAULT 0, data TEXT)'
    ),
  ]);
  // Kolom produk ditambahkan belakangan (KeuanganKu / FakturKu).
  try {
    await db.prepare('ALTER TABLE orders ADD COLUMN produk TEXT').run();
  } catch (_) {}
  await db.prepare("UPDATE orders SET produk = 'keuanganku' WHERE produk IS NULL").run();
  ready = true;
}

async function config(db) {
  const c = { ...DEF };
  if (!db) return c;
  const { results } = await db.prepare('SELECT k, v FROM settings').all();
  for (const r of results) if (KEYS.includes(r.k) && r.v != null) c[r.k] = r.v;
  return c;
}

// ---------- Keamanan admin: sesi login, 2FA (TOTP), batas percobaan ----------
const SESSION_DAYS = 30;
const MAX_FAILS = 5;
const LOCK_MIN = 15;

const getSetting = async (db, k) => {
  const r = await db.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first();
  return r ? r.v : null;
};
const putSetting = (db, k, v) =>
  db.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v).run();

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32encode(bytes) {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
function b32decode(s) {
  s = s.replace(/[\s=]/g, '').toUpperCase();
  let bits = 0, val = 0; const out = [];
  for (const ch of s) {
    const i = B32.indexOf(ch); if (i < 0) continue;
    val = (val << 5) | i; bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
  }
  return new Uint8Array(out);
}
async function totp(secret, step) {
  const key = await crypto.subtle.importKey('raw', b32decode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const msg = new ArrayBuffer(8);
  new DataView(msg).setUint32(4, step);
  new DataView(msg).setUint32(0, Math.floor(step / 2 ** 32));
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
  const o = h[19] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, '0');
}
// Kode berlaku untuk langkah 30 detik sekarang, sebelum, dan sesudahnya (toleransi jam HP).
async function checkOtp(secret, code) {
  code = String(code || '').replace(/\D/g, '');
  if (!secret || code.length !== 6) return false;
  const step = Math.floor(Date.now() / 30000);
  for (const d of [0, -1, 1]) if ((await totp(secret, step + d)) === code) return true;
  return false;
}
const randHex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
const ipOf = (req) => req.headers.get('cf-connecting-ip') || 'lokal';

async function isAdmin(req, db) {
  const a = req.headers.get('authorization') || '';
  if (!a.startsWith('Bearer s_')) return false;
  const row = await db.prepare('SELECT expires FROM sessions WHERE id = ?').bind(a.slice(7)).first();
  return !!row && row.expires > Date.now();
}

// Bandingkan teks tanpa bocor lewat waktu proses.
function same(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}

// ---------- Premium FakturKu: kode FK1- (Ed25519) atau uji coba aktif ----------
const FK_PUBLIC_KEY = 'YnJsi1IOB-rrGqkJbE_K0-sxnRNMbAtQyVoj5wMgJwc';
const b64uBytes = (s) => {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};
const normEmail = (e) => String(e || '').trim().toLowerCase();
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

async function fkLicensed(code, email) {
  try {
    code = String(code || '').replace(/\s/g, '');
    if (!code.startsWith('FK1-')) return false;
    const key = await crypto.subtle.importKey('raw', b64uBytes(FK_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    const msg = new TextEncoder().encode('FakturKu|premium|v1|' + email);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, b64uBytes(code.slice(4)), msg);
  } catch (_) {
    return false;
  }
}
async function fkPremium(db, email, code) {
  if (await fkLicensed(code, email)) return true;
  const t = await db.prepare('SELECT ends FROM trials WHERE email = ?').bind(email).first();
  return !!t && t.ends > Date.now();
}
// ---------- Halaman transparansi LPJKu ----------
async function lpLicensed(code, email) {
  try {
    code = String(code || '').replace(/\s/g, '');
    if (!code.startsWith('LP1-')) return false;
    const key = await crypto.subtle.importKey('raw', b64uBytes(FK_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    const msg = new TextEncoder().encode('LPJKu|premium|v1|' + email);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, b64uBytes(code.slice(4)), msg);
  } catch (_) {
    return false;
  }
}

// ---------- Ringkasan rapat TugasKu (AI): khusus pemegang kode TK1- ----------
async function tkLicensed(code, email) {
  try {
    code = String(code || '').replace(/\s/g, '');
    if (!code.startsWith('TK1-')) return false;
    const key = await crypto.subtle.importKey('raw', b64uBytes(FK_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    const msg = new TextEncoder().encode('TugasKu|premium|v1|' + email);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, b64uBytes(code.slice(4)), msg);
  } catch (_) {
    return false;
  }
}

// ---------- Asisten AI mode Chat KeuanganKu: kode KK1- atau uji coba server (trials_kk) ----------
async function kkLicensed(code, email) {
  try {
    code = String(code || '').replace(/\s/g, '');
    if (!code.startsWith('KK1-')) return false;
    const key = await crypto.subtle.importKey('raw', b64uBytes(FK_PUBLIC_KEY), { name: 'Ed25519' }, false, ['verify']);
    const msg = new TextEncoder().encode('KeuanganKu|premium|v1|' + email);
    return await crypto.subtle.verify({ name: 'Ed25519' }, key, b64uBytes(code.slice(4)), msg);
  } catch (_) {
    return false;
  }
}
async function kkPremium(db, email, code) {
  if (await kkLicensed(code, email)) return true;
  if (!db) return false;
  const t = await db.prepare('SELECT ends FROM trials_kk WHERE email = ?').bind(email).first();
  return !!t && t.ends > Date.now();
}

const TANYA_PROMPT = (q, ctx) =>
  'Kamu asisten keuangan pribadi di aplikasi KeuanganKu. Jawab dalam bahasa Indonesia sehari-hari yang ramah dan singkat ' +
  '(maksimal 120 kata), pakai angka dari DATA di bawah. Jangan mengarang angka yang tidak ada di DATA. Tulis rupiah seperti Rp15.000. ' +
  'Jika pesan pengguna sebenarnya mencatat transaksi (mis. "abis nraktir temen 3 orang masing2 25 rebu"), isi "transaksi" ' +
  'dan jawab singkat saja. Kategori HARUS salah satu nama di data (kategori_keluar / kategori_masuk); dompet HARUS nama di data atau kosong. ' +
  'Tanggal relatif dihitung dari hari_ini.\n\n' +
  'Balas HANYA dengan JSON valid (tanpa teks lain): ' +
  '{"jawab":"teks jawaban","transaksi":[{"jenis":"keluar|masuk","nominal":15000,"kategori":"Makan & Minum","dompet":"","tanggal":"YYYY-MM-DD","catatan":"seblak"}]}\n' +
  '"transaksi" berupa [] bila pesan hanya pertanyaan.\n\nDATA:\n' + JSON.stringify(ctx).slice(0, 60000) + '\n\nPESAN PENGGUNA:\n' + q;

function parseTanya(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    const j = JSON.parse(s.slice(a, b + 1));
    const str = (v, n) => String(v ?? '').trim().slice(0, n);
    return {
      ok: true,
      jawab: str(j.jawab, 2000),
      transaksi: (Array.isArray(j.transaksi) ? j.transaksi : [])
        .map((x) => ({
          jenis: x && x.jenis === 'masuk' ? 'masuk' : 'keluar',
          nominal: Math.round(Number(x && x.nominal) || 0),
          kategori: str(x && x.kategori, 60),
          dompet: str(x && x.dompet, 60),
          tanggal: /^\d{4}-\d{2}-\d{2}$/.test(str(x && x.tanggal, 10)) ? str(x.tanggal, 10) : '',
          catatan: str(x && x.catatan, 120),
        }))
        .filter((x) => x.nominal > 0 && x.nominal < 1e12)
        .slice(0, 10),
    };
  } catch (_) {
    return null;
  }
}

const RINGKAS_PROMPT = (tgl, peserta, transkrip) =>
  'Kamu membantu menulis notulen rapat berbahasa Indonesia. Dari transkrip rapat di bawah, buat ringkasan yang padat dan akurat. ' +
  'Jangan mengarang hal yang tidak ada di transkrip. Tanggal rapat: ' + tgl + '. Peserta: ' + (peserta.join(', ') || '-') + '.\n\n' +
  'Balas HANYA dengan JSON valid (tanpa teks lain) berbentuk:\n' +
  '{"pembahasan":"ringkasan pembahasan 3-8 kalimat","keputusan":["keputusan 1"],' +
  '"tindak_lanjut":[{"tugas":"apa yang harus dikerjakan","pj":"nama penanggung jawab atau kosong","tenggat":"YYYY-MM-DD atau kosong"}]}\n' +
  'Tenggat relatif (besok, Jumat depan) diubah menjadi tanggal berdasarkan tanggal rapat.\n\nTRANSKRIP:\n' + transkrip;

function parseRingkas(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    const j = JSON.parse(s.slice(a, b + 1));
    const str = (v, n) => String(v ?? '').trim().slice(0, n);
    return {
      ok: true,
      pembahasan: str(j.pembahasan, 4000),
      keputusan: (Array.isArray(j.keputusan) ? j.keputusan : []).map((x) => str(x, 500)).filter(Boolean).slice(0, 30),
      tindak_lanjut: (Array.isArray(j.tindak_lanjut) ? j.tindak_lanjut : [])
        .map((x) => ({ tugas: str(x && x.tugas, 300), pj: str(x && x.pj, 80), tenggat: /^\d{4}-\d{2}-\d{2}$/.test(str(x && x.tenggat, 10)) ? str(x.tenggat, 10) : '' }))
        .filter((x) => x.tugas)
        .slice(0, 40),
    };
  } catch (_) {
    return null;
  }
}

async function ringkasAI(env, prompt) {
  if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.RINGKAS_MODEL || 'claude-haiku-5-5', max_tokens: 2000, messages: [{ role: 'user', content: prompt }] }),
    });
    if (!r.ok) throw new Error('AI ' + r.status);
    const j = await r.json();
    return (j.content || []).map((c) => c.text || '').join('');
  }
  if (env.AI) {
    const r = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', { messages: [{ role: 'user', content: prompt }], max_tokens: 2000 });
    return r && (r.response || '');
  }
  return null;
}

const shareId = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(10))].map((b) => abc[b % abc.length]).join('');
};

const rupiah = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;

export async function onRequest({ request: req, env, params }) {
  const route = (params.route || []).join('/');
  const m = req.method;
  const db = env.DB;
  if (m === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
        'access-control-allow-headers': 'authorization,content-type',
      },
    });
  }
  try {
    if (db) await setup(db);

    // ---------- Publik ----------
    if (route === 'config' && m === 'GET') {
      return json(await config(db), 200, { 'cache-control': 'public, max-age=60' });
    }
    if (route === 'dl') {
      const app = new URL(req.url).searchParams.get('app');
      const tblDl = app === 'fk' ? 'downloads_fk' : app === 'ks' ? 'downloads_ks' : app === 'sk' ? 'downloads_sk' : app === 'hp' ? 'downloads_hp' : app === 'ak' ? 'downloads_ak' : app === 'as' ? 'downloads_as' : app === 'tb' ? 'downloads_tb' : app === 'ut' ? 'downloads_ut' : app === 'tk' ? 'downloads_tk' : app === 'lp' ? 'downloads_lp' : app === 'tg' ? 'downloads_tg' : 'downloads';
      if (db) {
        await db
          .prepare(`INSERT INTO ${tblDl} (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1`)
          .bind(today())
          .run();
      }
      const apkPath = app === 'fk' ? APK_FK : app === 'ks' ? APK_KS : app === 'sk' ? APK_SK : app === 'hp' ? APK_HP : app === 'ak' ? APK_AK : app === 'as' ? APK_AS : app === 'tb' ? APK_TB : app === 'ut' ? APK_UT : app === 'tk' ? APK_TK : app === 'lp' ? APK_LP : app === 'tg' ? APK_TG : APK;
      if (m === 'GET') return Response.redirect(new URL(apkPath, req.url).toString(), 302);
      return new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*' } });
    }

    if (route === 'tanya' && m === 'POST') {
      const cors = { 'access-control-allow-origin': '*' };
      const b = await req.json().catch(() => ({}));
      const email = normEmail(b.email);
      if (!validEmail(email) || !(await kkPremium(db, email, b.code))) {
        return json({ ok: false, error: 'Asisten AI khusus KeuanganKu Premium (masuk dengan akun Google pembeli).' }, 403, cors);
      }
      const q = String(b.q || '').trim().slice(0, 1000);
      if (!q) return json({ ok: false, error: 'Pesan kosong.' }, 400, cors);
      let used = 0;
      if (db) {
        const u = await db.prepare('SELECT n FROM tanya_usage WHERE email = ? AND day = ?').bind(email, today()).first();
        used = u ? u.n : 0;
        if (used >= 30) return json({ ok: false, error: 'Batas 30 pertanyaan AI hari ini sudah tercapai. Coba lagi besok, ya.' }, 429, cors);
        await db.prepare('INSERT INTO tanya_usage (email, day, n) VALUES (?, ?, 1) ON CONFLICT(email, day) DO UPDATE SET n = n + 1').bind(email, today()).run();
      }
      const ctx = b.ctx && typeof b.ctx === 'object' ? b.ctx : {};
      let text;
      try {
        text = await ringkasAI(env, TANYA_PROMPT(q, ctx));
      } catch (_) {
        return json({ ok: false, error: 'Asisten AI sedang sibuk. Coba lagi sebentar lagi.' }, 502, cors);
      }
      if (text == null) return json({ ok: false, error: 'Asisten AI belum diaktifkan di server.' }, 501, cors);
      const out = parseTanya(text);
      if (!out) return json({ ok: false, error: 'Jawaban AI tidak terbaca. Coba tulis ulang pertanyaannya.' }, 502, cors);
      out.sisa = Math.max(0, 30 - used - 1);
      return json(out, 200, cors);
    }

    if (route === 'ringkas' && m === 'POST') {
      const cors = { 'access-control-allow-origin': '*' };
      const b = await req.json().catch(() => ({}));
      const email = normEmail(b.email);
      if (!validEmail(email) || !(await tkLicensed(b.code, email))) return json({ ok: false, error: 'Ringkasan AI khusus Premium.' }, 403, cors);
      const transkrip = String(b.transkrip || '').slice(-60000);
      if (transkrip.trim().length < 20) return json({ ok: false, error: 'Transkrip terlalu pendek.' }, 400, cors);
      if (db) {
        const u = await db.prepare('SELECT n FROM ringkas_usage WHERE email = ? AND day = ?').bind(email, today()).first();
        if (u && u.n >= 30) return json({ ok: false, error: 'Batas 30 ringkasan per hari tercapai.' }, 429, cors);
        await db.prepare('INSERT INTO ringkas_usage (email, day, n) VALUES (?, ?, 1) ON CONFLICT(email, day) DO UPDATE SET n = n + 1').bind(email, today()).run();
      }
      const tgl = /^\d{4}-\d{2}-\d{2}$/.test(String(b.tanggal || '')) ? b.tanggal : today();
      const peserta = (Array.isArray(b.peserta) ? b.peserta : []).map((x) => String(x).slice(0, 80)).slice(0, 50);
      let text;
      try {
        text = await ringkasAI(env, RINGKAS_PROMPT(tgl, peserta, transkrip));
      } catch (_) {
        return json({ ok: false, error: 'Layanan AI sedang sibuk.' }, 502, cors);
      }
      if (text == null) return json({ ok: false, error: 'Layanan AI belum diaktifkan di server.' }, 501, cors);
      const out = parseRingkas(text);
      if (!out) return json({ ok: false, error: 'Ringkasan AI tidak terbaca.' }, 502, cors);
      return json(out, 200, cors);
    }

    // ---------- Uji coba Premium (FakturKu: tabel trials, KeuanganKu: tabel trials_kk) ----------
    if (route === 'trial' && (m === 'GET' || m === 'POST')) {
      if (!db) return json({ error: 'Database belum siap.' }, 500);
      const u = new URL(req.url);
      const body = m === 'POST' ? await req.json() : {};
      const app = u.searchParams.get('app') || body.app;
      const kk = app === 'kk', ks = app === 'ks';
      const tbl = kk ? 'trials_kk' : ks ? 'trials_ks' : 'trials';
      const email = normEmail(m === 'GET' ? u.searchParams.get('email') : body.email);
      if (!validEmail(email)) return json({ error: 'Email tidak valid.' }, 400);
      const cfg = await config(db);
      const days = Math.max(0, Math.min(365, parseInt(kk ? cfg.kk_trial_hari : ks ? cfg.ks_trial_hari : cfg.fk_trial_hari, 10) || 0));
      let t = await db.prepare(`SELECT started, ends, days FROM ${tbl} WHERE email = ?`).bind(email).first();
      if (!t && m === 'POST') {
        if (!days) return json({ error: 'Uji coba sedang tidak tersedia.', days: 0 }, 403);
        const now = Date.now();
        t = { started: now, ends: now + days * 864e5, days };
        await db.prepare(`INSERT INTO ${tbl} (email, started, ends, days) VALUES (?, ?, ?, ?)`).bind(email, t.started, t.ends, days).run();
      }
      if (!t) return json({ used: false, days });
      return json({ used: true, started: t.started, ends: t.ends, days: t.days, active: t.ends > Date.now() });
    }

    // ---------- Halaman transparansi LPJKu: /lpj/<id> ----------
    if (route === 'lpj') {
      if (!db) return json({ error: 'Database belum siap.' }, 500);
      const url = new URL(req.url);
      if (m === 'GET') {
        const r = await db.prepare('SELECT data, updated FROM lpj_pages WHERE id = ?').bind(url.searchParams.get('id') || '').first();
        if (!r) return json({ error: 'Laporan tidak ditemukan.' }, 404);
        return json({ data: JSON.parse(r.data), updated: r.updated });
      }
      const b = await req.json().catch(() => ({}));
      const email = normEmail(b.email);
      if (!validEmail(email)) return json({ error: 'Masuk dengan Google dulu.' }, 400);
      const licensed = await lpLicensed(b.license, email);
      if (m === 'DELETE') {
        await db.prepare('DELETE FROM lpj_pages WHERE id = ? AND email = ?').bind(String(b.id || ''), email).run();
        return json({ ok: true });
      }
      if (m === 'POST') {
        const data = JSON.stringify(b.data || {});
        if (data.length > 600000) return json({ error: 'Data laporan terlalu besar (kecilkan logo).' }, 413);
        const now = Date.now();
        let id = String(b.id || '');
        const own = id ? await db.prepare('SELECT email FROM lpj_pages WHERE id = ?').bind(id).first() : null;
        if (own && own.email === email) {
          await db.prepare('UPDATE lpj_pages SET data = ?, updated = ? WHERE id = ?').bind(data, now, id).run();
        } else {
          const c = await db.prepare('SELECT COUNT(*) AS n FROM lpj_pages WHERE email = ?').bind(email).first();
          // Tanpa kode Premium (masa uji coba): 1 halaman. Premium: sampai 2000 halaman.
          if (!licensed && c.n >= 1) return json({ error: 'Halaman transparansi lebih dari satu kegiatan adalah fitur Premium.' }, 403);
          if (c.n >= 2000) return json({ error: 'Batas halaman tercapai.' }, 429);
          id = shareId();
          await db.prepare('INSERT INTO lpj_pages (id, email, created, updated, data) VALUES (?, ?, ?, ?, ?)').bind(id, email, now, now, data).run();
        }
        return json({ id, url: `${url.origin}/lpj/${id}` });
      }
    }

    // ---------- Tagihan online FakturKu ----------
    if (route === 'share') {
      if (!db) return json({ error: 'Database belum siap.' }, 500);
      const url = new URL(req.url);
      if (m === 'GET') {
        const id = url.searchParams.get('id') || '';
        const r = await db.prepare('SELECT data, updated FROM shares WHERE id = ?').bind(id).first();
        if (!r) return json({ error: 'Tagihan tidak ditemukan.' }, 404);
        return json({ data: JSON.parse(r.data), updated: r.updated });
      }
      const b = await req.json();
      const email = normEmail(b.email);
      if (!validEmail(email)) return json({ error: 'Masuk dengan Google dulu.' }, 400);
      if (!(await fkPremium(db, email, b.license))) return json({ error: 'Link tagihan online adalah fitur Premium.' }, 403);
      if (m === 'DELETE') {
        await db.prepare('DELETE FROM shares WHERE id = ? AND email = ?').bind(String(b.id || ''), email).run();
        return json({ ok: true });
      }
      if (m === 'POST') {
        const data = JSON.stringify(b.data || {});
        if (data.length > 300000) return json({ error: 'Data tagihan terlalu besar (kecilkan logo / QRIS).' }, 413);
        const now = Date.now();
        let id = String(b.id || '');
        const own = id ? await db.prepare('SELECT email FROM shares WHERE id = ?').bind(id).first() : null;
        if (own && own.email === email) {
          await db.prepare('UPDATE shares SET data = ?, updated = ? WHERE id = ?').bind(data, now, id).run();
        } else {
          // Batas wajar per akun supaya database tidak disalahgunakan.
          const c = await db.prepare('SELECT COUNT(*) AS n FROM shares WHERE email = ?').bind(email).first();
          if (c.n >= 5000) return json({ error: 'Batas link tagihan tercapai.' }, 429);
          id = shareId();
          await db.prepare('INSERT INTO shares (id, email, created, updated, data) VALUES (?, ?, ?, ?, ?)').bind(id, email, now, now, data).run();
        }
        return json({ id, url: `${url.origin}/fakturku/i/${id}` });
      }
    }

    // ---------- Toko adhyradigitech.my.id: catat kode Premium yang dibuat otomatis ----------
    // Dipanggil server toko setelah pembayaran iPaymu lunas. Rahasia TOKO_SECRET diatur di
    // Cloudflare (Pages > kelolakeuanganku > Settings > Variables and Secrets), sama dengan di config toko.
    if (route === 'toko/order' && m === 'POST') {
      if (!env.TOKO_SECRET) return json({ error: 'TOKO_SECRET belum diatur di Cloudflare.' }, 500);
      if (!same(req.headers.get('x-toko-secret') || '', env.TOKO_SECRET)) return json({ error: 'Tidak diizinkan.' }, 401);
      const b = await req.json();
      const email = String(b.email || '').trim().toLowerCase();
      const code = String(b.code || '').trim();
      const ref = String(b.ref || '').trim().slice(0, 120);
      const produk = produkOf(code);
      if (!validEmail(email) || !produk || !ref) return json({ error: 'Email / kode / ref tidak valid.' }, 400);
      const catatan = 'Toko #' + ref + (b.catatan ? ' · ' + String(b.catatan).slice(0, 200) : '');
      const ada = await db.prepare('SELECT id FROM orders WHERE code = ? AND catatan LIKE ?').bind(code, 'Toko #' + ref + '%').first();
      if (ada) return json({ ok: true, dup: true });
      const created = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
      await db
        .prepare('INSERT INTO orders (created, email, code, harga, catatan, sumber, produk) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(created, email, code, String(b.harga || ''), catatan, 'toko', produk)
        .run();
      return json({ ok: true });
    }

    // ---------- Login admin ----------
    if (route === 'login' && m === 'POST') {
      if (!db) return json({ error: 'Database belum disambungkan (binding D1 "DB").' }, 500);
      if (!env.ADMIN_TOKEN) return json({ error: 'ADMIN_TOKEN belum diatur di Cloudflare.' }, 500);
      const ip = ipOf(req), now = Date.now();
      const f = await db.prepare('SELECT n, until FROM fails WHERE ip = ?').bind(ip).first();
      if (f && f.until > now) {
        const menit = Math.ceil((f.until - now) / 60000);
        return json({ error: `Terlalu banyak percobaan salah. Coba lagi dalam ${menit} menit.` }, 429);
      }
      const b = await req.json();
      const on = (await getSetting(db, 'totp_on')) === '1';
      const fail = async (msg) => {
        const n = (f && f.until <= now && f.n >= MAX_FAILS ? 0 : f ? f.n : 0) + 1;
        const until = n >= MAX_FAILS ? now + LOCK_MIN * 60000 : 0;
        await db.prepare('INSERT INTO fails (ip, n, until) VALUES (?, ?, ?) ON CONFLICT(ip) DO UPDATE SET n = excluded.n, until = excluded.until')
          .bind(ip, n, until).run();
        const sisa = MAX_FAILS - n;
        return json({ error: until ? `${msg} Panel dikunci ${LOCK_MIN} menit.` : `${msg} Sisa ${sisa} percobaan.` }, 401);
      };
      if (!same(b.password || '', env.ADMIN_TOKEN)) return fail('Password admin salah.');
      if (on) {
        if (!b.otp) return json({ need_otp: true }, 401);
        if (!(await checkOtp(await getSetting(db, 'totp_secret'), b.otp))) return fail('Kode OTP salah.');
      }
      await db.prepare('DELETE FROM fails WHERE ip = ?').bind(ip).run();
      await db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now).run();
      const id = 's_' + randHex(24);
      await db.prepare('INSERT INTO sessions (id, expires) VALUES (?, ?)').bind(id, now + SESSION_DAYS * 864e5).run();
      return json({ session: id, totp_on: on });
    }

    // ---------- Admin ----------
    if (!db) return json({ error: 'Database belum disambungkan (binding D1 "DB").' }, 500);
    if (!(await isAdmin(req, db))) return json({ error: 'Sesi berakhir. Silakan masuk lagi.', relogin: true }, 401);

    if (route === 'logout' && m === 'POST') {
      const all = new URL(req.url).searchParams.get('all') === '1';
      if (all) await db.prepare('DELETE FROM sessions').run();
      else await db.prepare('DELETE FROM sessions WHERE id = ?').bind((req.headers.get('authorization') || '').slice(7)).run();
      return json({ ok: true });
    }

    // ---------- 2FA (kode OTP dari aplikasi authenticator) ----------
    if (route === '2fa' && m === 'GET') {
      return json({ on: (await getSetting(db, 'totp_on')) === '1' });
    }
    if (route === '2fa/setup' && m === 'POST') {
      const secret = b32encode(crypto.getRandomValues(new Uint8Array(20)));
      await putSetting(db, 'totp_pending', secret);
      const label = encodeURIComponent('KeuanganKu Admin');
      return json({
        secret,
        uri: `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent('KeuanganKu')}&algorithm=SHA1&digits=6&period=30`,
      });
    }
    if (route === '2fa/enable' && m === 'POST') {
      const b = await req.json();
      const pending = await getSetting(db, 'totp_pending');
      if (!pending) return json({ error: 'Mulai pengaturan 2FA dulu.' }, 400);
      if (!(await checkOtp(pending, b.otp))) return json({ error: 'Kode OTP salah. Pastikan jam HP otomatis.' }, 400);
      await putSetting(db, 'totp_secret', pending);
      await putSetting(db, 'totp_on', '1');
      await db.prepare("DELETE FROM settings WHERE k = 'totp_pending'").run();
      return json({ on: true });
    }
    if (route === '2fa/disable' && m === 'POST') {
      const b = await req.json();
      if (!(await checkOtp(await getSetting(db, 'totp_secret'), b.otp))) return json({ error: 'Kode OTP salah.' }, 400);
      await putSetting(db, 'totp_on', '0');
      return json({ on: false });
    }

    if (route === 'ping') return json({ ok: true, totp_on: (await getSetting(db, 'totp_on')) === '1' });

    if (route === 'config' && m === 'POST') {
      const body = await req.json();
      const st = db.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v');
      const batch = [];
      for (const k of KEYS) if (typeof body[k] === 'string') batch.push(st.bind(k, body[k].trim()));
      if (batch.length) await db.batch(batch);
      return json(await config(db));
    }

    if (route === 'stats') {
      const t = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads').first();
      const d = await db.prepare('SELECT n FROM downloads WHERE day = ?').bind(today()).first();
      const { results: days } = await db
        .prepare('SELECT day, n FROM downloads ORDER BY day DESC LIMIT 30')
        .all();
      const { results: ord } = await db.prepare('SELECT created, harga, produk FROM orders').all();
      const fkT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_fk').first();
      const fkD = await db.prepare('SELECT n FROM downloads_fk WHERE day = ?').bind(today()).first();
      const ksT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_ks').first();
      const ksD = await db.prepare('SELECT n FROM downloads_ks WHERE day = ?').bind(today()).first();
      const skT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_sk').first();
      const skD = await db.prepare('SELECT n FROM downloads_sk WHERE day = ?').bind(today()).first();
      const hpT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_hp').first();
      const hpD = await db.prepare('SELECT n FROM downloads_hp WHERE day = ?').bind(today()).first();
      const akT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_ak').first();
      const akD = await db.prepare('SELECT n FROM downloads_ak WHERE day = ?').bind(today()).first();
      const asT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_as').first();
      const asD = await db.prepare('SELECT n FROM downloads_as WHERE day = ?').bind(today()).first();
      const tbT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_tb').first();
      const tbD = await db.prepare('SELECT n FROM downloads_tb WHERE day = ?').bind(today()).first();
      const utT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_ut').first();
      const utD = await db.prepare('SELECT n FROM downloads_ut WHERE day = ?').bind(today()).first();
      const tkT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_tk').first();
      const tkD = await db.prepare('SELECT n FROM downloads_tk WHERE day = ?').bind(today()).first();
      const lpT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_lp').first();
      const lpD = await db.prepare('SELECT n FROM downloads_lp WHERE day = ?').bind(today()).first();
      const tgT = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads_tg').first();
      const tgD = await db.prepare('SELECT n FROM downloads_tg WHERE day = ?').bind(today()).first();
      const per = { keuanganku: { n: 0, rp: 0 }, fakturku: { n: 0, rp: 0 }, kasirku: { n: 0, rp: 0 }, stokku: { n: 0, rp: 0 }, hppku: { n: 0, rp: 0 }, akuntansiku: { n: 0, rp: 0 }, asetku: { n: 0, rp: 0 }, tabunganku: { n: 0, rp: 0 }, utangku: { n: 0, rp: 0 }, tugasku: { n: 0, rp: 0 }, lpjku: { n: 0, rp: 0 }, tagihanku: { n: 0, rp: 0 } };
      const day = today();
      const month = day.slice(0, 7);
      let penjualan = 0, pendapatan = 0, bulanIni = 0, pendapatanBulanIni = 0;
      for (const o of ord) {
        penjualan++;
        pendapatan += rupiah(o.harga);
        const pp = per[o.produk] || per.keuanganku;
        pp.n++;
        pp.rp += rupiah(o.harga);
        if ((o.created || '').startsWith(month)) {
          bulanIni++;
          pendapatanBulanIni += rupiah(o.harga);
        }
      }
      return json({
        unduhan_total: t.total,
        unduhan_hari_ini: d ? d.n : 0,
        unduhan_harian: days.reverse(),
        penjualan_total: penjualan,
        pendapatan_total: pendapatan,
        penjualan_bulan_ini: bulanIni,
        pendapatan_bulan_ini: pendapatanBulanIni,
        per_produk: per,
        fk_unduhan_total: fkT.total,
        fk_unduhan_hari_ini: fkD ? fkD.n : 0,
        ks_unduhan_total: ksT.total,
        ks_unduhan_hari_ini: ksD ? ksD.n : 0,
        sk_unduhan_total: skT.total,
        sk_unduhan_hari_ini: skD ? skD.n : 0,
        hp_unduhan_total: hpT.total,
        hp_unduhan_hari_ini: hpD ? hpD.n : 0,
        ak_unduhan_total: akT.total,
        ak_unduhan_hari_ini: akD ? akD.n : 0,
        as_unduhan_total: asT.total,
        as_unduhan_hari_ini: asD ? asD.n : 0,
        tb_unduhan_total: tbT.total,
        tb_unduhan_hari_ini: tbD ? tbD.n : 0,
        ut_unduhan_total: utT.total,
        ut_unduhan_hari_ini: utD ? utD.n : 0,
        tk_unduhan_total: tkT.total,
        tk_unduhan_hari_ini: tkD ? tkD.n : 0,
        lp_unduhan_total: lpT.total,
        lp_unduhan_hari_ini: lpD ? lpD.n : 0,
        tg_unduhan_total: tgT.total,
        tg_unduhan_hari_ini: tgD ? tgD.n : 0,
      });
    }

    if (route === 'trials' && m === 'GET' && new URL(req.url).searchParams.get('app') === 'ks') {
      const { results } = await db
        .prepare(
          "SELECT t.email, t.started, t.ends, t.days, " +
            "(SELECT COUNT(*) FROM orders o WHERE lower(o.email) = t.email AND o.produk = 'kasirku') AS beli " +
            'FROM trials_ks t ORDER BY t.started DESC LIMIT 500'
        )
        .all();
      return json(results);
    }

    if (route === 'trials' && m === 'GET' && new URL(req.url).searchParams.get('app') === 'kk') {
      const { results } = await db
        .prepare(
          "SELECT t.email, t.started, t.ends, t.days, " +
            "(SELECT COUNT(*) FROM orders o WHERE lower(o.email) = t.email AND (o.produk = 'keuanganku' OR o.produk IS NULL OR o.produk = '')) AS beli " +
            'FROM trials_kk t ORDER BY t.started DESC LIMIT 500'
        )
        .all();
      return json(results);
    }

    if (route === 'trials' && m === 'GET') {
      const { results } = await db
        .prepare(
          "SELECT t.email, t.started, t.ends, t.days, " +
            "(SELECT COUNT(*) FROM orders o WHERE lower(o.email) = t.email AND o.produk = 'fakturku') AS beli, " +
            "(SELECT COUNT(*) FROM shares s WHERE s.email = t.email) AS link " +
            'FROM trials t ORDER BY t.started DESC LIMIT 500'
        )
        .all();
      return json(results);
    }

    if (route === 'orders' && m === 'GET') {
      const q = new URL(req.url).searchParams.get('q') || '';
      const pr = new URL(req.url).searchParams.get('produk') || '';
      const st = q
        ? db.prepare('SELECT * FROM orders WHERE email LIKE ? ORDER BY id DESC LIMIT 500').bind('%' + q.toLowerCase() + '%')
        : db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 500');
      const { results } = await st.all();
      return json(pr ? results.filter((o) => (o.produk || 'keuanganku') === pr) : results);
    }

    if (route === 'orders' && m === 'POST') {
      const b = await req.json();
      const email = String(b.email || '').trim().toLowerCase();
      const code = String(b.code || '').trim();
      const produk = produkOf(code);
      if (!email || !produk) return json({ error: 'Email / kode tidak valid.' }, 400);
      const cfg = await config(db);
      const harga = String(b.harga || (produk === 'fakturku' ? cfg.fk_harga : produk === 'kasirku' ? cfg.ks_harga : produk === 'stokku' ? cfg.sk_harga : produk === 'hppku' ? cfg.hp_harga : produk === 'akuntansiku' ? cfg.ak_harga : produk === 'asetku' ? cfg.as_harga : produk === 'tabunganku' ? cfg.tb_harga : produk === 'utangku' ? cfg.ut_harga : produk === 'tugasku' ? cfg.tk_harga : produk === 'lpjku' ? cfg.lp_harga : produk === 'tagihanku' ? cfg.tg_harga : cfg.harga));
      const created = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16);
      await db
        .prepare('INSERT INTO orders (created, email, code, harga, catatan, sumber, produk) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(created, email, code, harga, String(b.catatan || ''), String(b.sumber || 'admin'), produk)
        .run();
      return json({ ok: true });
    }

    if (route === 'orders' && m === 'DELETE') {
      const id = Number(new URL(req.url).searchParams.get('id'));
      if (!id) return json({ error: 'ID tidak valid.' }, 400);
      await db.prepare('DELETE FROM orders WHERE id = ?').bind(id).run();
      return json({ ok: true });
    }

    // Data laporan untuk export Excel. ?from=YYYY-MM-DD&to=YYYY-MM-DD (kosong = semua)
    if (route === 'report') {
      const sp = new URL(req.url).searchParams;
      const from = sp.get('from') || '0000-01-01';
      const to = sp.get('to') || '9999-12-31';
      const { results: orders } = await db
        .prepare('SELECT * FROM orders WHERE substr(created,1,10) BETWEEN ? AND ? ORDER BY id ASC')
        .bind(from, to)
        .all();
      const { results: downloads } = await db
        .prepare('SELECT day, n FROM downloads WHERE day BETWEEN ? AND ? ORDER BY day ASC')
        .bind(from, to)
        .all();
      const t = await db.prepare('SELECT COALESCE(SUM(n),0) AS total FROM downloads').first();
      const all = await db.prepare('SELECT COUNT(*) AS n FROM orders').first();
      return json({ orders, downloads, unduhan_sepanjang_waktu: t.total, penjualan_sepanjang_waktu: all.n, config: await config(db) });
    }

    return json({ error: 'Tidak ditemukan.' }, 404);
  } catch (e) {
    return json({ error: String(e && e.message ? e.message : e) }, 500);
  }
}

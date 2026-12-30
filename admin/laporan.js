// Laporan Excel (.xlsx) untuk pembukuan KeuanganKu Premium — dibuat langsung di browser, tanpa library luar.
(function () {
  'use strict';

  const BRAND = 'FF0F766E';
  const enc = new TextEncoder();

  // ---------- ZIP (tanpa kompresi) ----------
  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(b) {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zip(files) {
    const parts = [], central = [];
    let offset = 0;
    for (const [name, text] of files) {
      const data = enc.encode(text), nm = enc.encode(name), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
      h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nm, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, nm.length, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), nm);
      offset += 30 + nm.length + data.length;
    }
    const csize = central.reduce((a, p) => a + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, csize, true); e.setUint32(16, offset, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
  }

  // ---------- Gaya ----------
  // Indeks gaya (cellXfs) — lihat STYLES di bawah.
  const S = {
    title: 1, subtitle: 2, meta: 3, header: 4,
    text: 5, textZ: 6, money: 7, moneyZ: 8, num: 9, numZ: 10, date: 11, dateZ: 12,
    totLabel: 13, totMoney: 14, totNum: 15, section: 16, footer: 17,
    kvLabel: 18, kvMoney: 19, kvNum: 20, code: 21, codeZ: 22,
  };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;Rp&quot;\\ #,##0;[Red]\\-&quot;Rp&quot;\\ #,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts>
<fonts count="10">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><color rgb="${BRAND}"/><name val="Calibri"/></font>
<font><i/><sz val="9"/><color rgb="FF6B7280"/><name val="Calibri"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
<font><b/><sz val="10"/><color rgb="${BRAND}"/><name val="Calibri"/></font>
<font><i/><sz val="8"/><color rgb="FF9CA3AF"/><name val="Calibri"/></font>
<font><b/><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
<font><sz val="8"/><color rgb="FF6B7280"/><name val="Consolas"/></font>
</fonts>
<fills count="6">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="${BRAND}"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFE6F3F1"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF4FAF9"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFD5EEEA"/></patternFill></fill>
</fills>
<borders count="3">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right><top style="thin"><color rgb="FFD1D5DB"/></top><bottom style="thin"><color rgb="FFD1D5DB"/></bottom><diagonal/></border>
<border><left style="thin"><color rgb="FFD1D5DB"/></left><right style="thin"><color rgb="FFD1D5DB"/></right><top style="medium"><color rgb="${BRAND}"/></top><bottom style="medium"><color rgb="${BRAND}"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="23">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="164" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="3" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="3" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="165" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="165" fontId="5" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="6" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="164" fontId="6" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="3" fontId="6" fillId="5" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" indent="1"/></xf>
<xf numFmtId="164" fontId="8" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="3" fontId="8" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="9" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="9" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  // ---------- Lembar kerja ----------
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const col = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const serial = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5; };

  class Sheet {
    constructor(name, widths, landscape) { this.name = name; this.widths = widths; this.landscape = !!landscape; this.rows = {}; this.heights = {}; this.merges = []; this.r = 0; }
    set(r, c, v, s) { (this.rows[r] = this.rows[r] || {})[c] = { v, s }; }
    merge(r, c0, c1, v, s) { for (let c = c0; c <= c1; c++) this.set(r, c, c === c0 ? v : null, s); if (c1 > c0) this.merges.push(`${col(c0)}${r + 1}:${col(c1)}${r + 1}`); }
    xml() {
      let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
      x += '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/>';
      x += '<cols>' + this.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('') + '</cols><sheetData>';
      const rs = Object.keys(this.rows).map(Number).sort((a, b) => a - b);
      for (const r of rs) {
        const h = this.heights[r];
        x += `<row r="${r + 1}"${h ? ` ht="${h}" customHeight="1"` : ''}>`;
        const cs = Object.keys(this.rows[r]).map(Number).sort((a, b) => a - b);
        for (const c of cs) {
          const { v, s } = this.rows[r][c], ref = col(c) + (r + 1), st = s ? ` s="${s}"` : '';
          if (v === null || v === undefined || v === '') x += `<c r="${ref}"${st}/>`;
          else if (typeof v === 'number') x += `<c r="${ref}"${st}><v>${v}</v></c>`;
          else if (typeof v === 'object' && v.f) x += `<c r="${ref}"${st}><f>${esc(v.f)}</f></c>`;
          else x += `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
        }
        x += '</row>';
      }
      x += '</sheetData>';
      if (this.merges.length) x += `<mergeCells count="${this.merges.length}">` + this.merges.map((m) => `<mergeCell ref="${m}"/>`).join('') + '</mergeCells>';
      x += '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>';
      x += `<pageSetup paperSize="9" orientation="${this.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>`;
      return x + '</worksheet>';
    }
    // Kop laporan
    head(title, sub, meta) {
      const last = this.widths.length - 1;
      this.merge(0, 0, last, title, S.title); this.heights[0] = 30;
      this.merge(1, 0, last, sub, S.subtitle); this.heights[1] = 20;
      this.merge(2, 0, last, meta, S.meta);
      this.r = 4;
    }
    section(t) { this.set(this.r, 0, t.toUpperCase(), S.section); this.heights[this.r] = 20; this.r++; }
    header(h) { h.forEach((t, i) => this.set(this.r, i, t, S.header)); this.heights[this.r] = 22; this.r++; }
    footer(text) { this.r++; this.merge(this.r, 0, this.widths.length - 1, text, S.footer); this.r++; }
  }

  // ---------- Laporan ----------
  const rupiah = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tgl = (ymd) => { const [y, m, d] = ymd.split('-').map(Number); return `${d} ${BULAN[m - 1]} ${y}`; };

  function build(data, label, from, to) {
    const now = new Date(Date.now() + 7 * 3600e3);
    const printed = `Dicetak ${tgl(now.toISOString().slice(0, 10))}, ${now.toISOString().slice(11, 16)} WIB`;
    const sub = `KeuanganKu Premium  •  Periode: ${label}`;
    const company = '© 2026 PT Adhyra Digital Technology';
    const orders = data.orders, dls = data.downloads;
    const pendapatan = orders.reduce((a, o) => a + rupiah(o.harga), 0);
    const unduhan = dls.reduce((a, d) => a + d.n, 0);

    // 1. Ringkasan
    const r = new Sheet('Ringkasan', [6, 38, 22]);
    r.head('LAPORAN PENJUALAN & UNDUHAN', sub, printed);
    r.section('Ringkasan periode');
    r.header(['No', 'Keterangan', 'Nilai']);
    const k0 = r.r + 1; // baris Excel pertama ringkasan
    const kv = [
      ['Jumlah kode Premium terjual', orders.length, S.kvNum],
      ['Total pendapatan', pendapatan, S.kvMoney],
      ['Rata-rata per penjualan', orders.length ? { f: `IFERROR(C${k0 + 1}/C${k0},0)` } : 0, S.kvMoney],
      ['Jumlah unduhan APK', unduhan, S.kvNum],
      ['Rasio penjualan / unduhan', unduhan ? { f: `IFERROR(TEXT(C${k0}/C${k0 + 3},"0.0%"),"-")` } : '-', S.kvNum],
    ];
    kv.forEach(([k, v, s], i) => { r.set(r.r, 0, i + 1, S.num); r.set(r.r, 1, k, S.kvLabel); r.set(r.r, 2, v, s); r.heights[r.r] = 20; r.r++; });
    r.r++;
    r.section('Sepanjang waktu');
    r.header(['No', 'Keterangan', 'Nilai']);
    [['Total kode Premium terjual', data.penjualan_sepanjang_waktu], ['Total unduhan APK', data.unduhan_sepanjang_waktu]].forEach(([k, v], i) => {
      r.set(r.r, 0, i + 1, S.num); r.set(r.r, 1, k, S.kvLabel); r.set(r.r, 2, v, S.kvNum); r.heights[r.r] = 20; r.r++;
    });
    r.r++;
    r.section('Harga saat ini');
    r.set(r.r, 1, 'Harga Premium', S.kvLabel); r.set(r.r, 2, rupiah(data.config.harga), S.kvMoney); r.r++;
    r.footer(`Dibuat otomatis dari panel admin KeuanganKu  •  ${company}`);

    // 2. Penjualan
    const p = new Sheet('Penjualan', [6, 13, 32, 30, 16, 12, 52], true);
    p.head('DAFTAR PENJUALAN PREMIUM', sub, printed);
    p.header(['No', 'Tanggal', 'Email pembeli', 'Aplikasi · catatan', 'Harga', 'Jam (WIB)', 'Kode Premium']);
    const p0 = p.r;
    orders.forEach((o, i) => {
      const z = i % 2 === 1, d = (o.created || '').slice(0, 10), jam = (o.created || '').slice(11, 16);
      p.set(p.r, 0, i + 1, z ? S.numZ : S.num);
      p.set(p.r, 1, d ? serial(d) : '-', z ? S.dateZ : S.date);
      p.set(p.r, 2, o.email, z ? S.textZ : S.text);
      p.set(p.r, 3, (String(o.code).startsWith('FK1-') ? 'FakturKu' : String(o.code).startsWith('KS1-') ? 'KasirKu' : String(o.code).startsWith('SK1-') ? 'StokKu' : String(o.code).startsWith('HP1-') ? 'HPPKu' : String(o.code).startsWith('AK1-') ? 'AkuntansiKu' : String(o.code).startsWith('AS1-') ? 'AsetKu' : String(o.code).startsWith('TB1-') ? 'TabunganKu' : String(o.code).startsWith('UT1-') ? 'UtangKu' : String(o.code).startsWith('TK1-') ? 'TugasKu' : String(o.code).startsWith('LP1-') ? 'LPJKu' : String(o.code).startsWith('TG1-') ? 'TagihanKu' : 'KeuanganKu') + (o.catatan ? ' · ' + o.catatan : ''), z ? S.textZ : S.text);
      p.set(p.r, 4, rupiah(o.harga), z ? S.moneyZ : S.money);
      p.set(p.r, 5, jam || '-', z ? S.numZ : S.num);
      p.set(p.r, 6, o.code, z ? S.codeZ : S.code);
      p.heights[p.r] = 30;
      p.r++;
    });
    if (!orders.length) { p.merge(p.r, 0, 6, 'Tidak ada penjualan pada periode ini', S.text); p.r++; }
    p.set(p.r, 0, '', S.totLabel); p.set(p.r, 1, '', S.totLabel);
    p.set(p.r, 2, `Total (${orders.length} penjualan)`, S.totLabel); p.set(p.r, 3, '', S.totLabel);
    p.set(p.r, 4, orders.length ? { f: `SUM(E${p0 + 1}:E${p.r})` } : 0, S.totMoney);
    p.set(p.r, 5, '', S.totLabel); p.set(p.r, 6, '', S.totLabel); p.heights[p.r] = 22; p.r++;
    p.footer(company);
    // Rumus ringkasan menunjuk ke baris data penjualan yang sebenarnya.
    if (orders.length) r.rows[k0][2] = { v: { f: `SUM(Penjualan!E${p0 + 1}:E${p0 + orders.length})` }, s: S.kvMoney };

    // 3. Per bulan
    const b = new Sheet('Per Bulan', [6, 22, 16, 20, 16]);
    b.head('REKAP PER BULAN', sub, printed);
    b.header(['No', 'Bulan', 'Terjual', 'Pendapatan', 'Unduhan APK']);
    const months = {};
    orders.forEach((o) => { const k = (o.created || '').slice(0, 7); (months[k] = months[k] || { n: 0, rp: 0, dl: 0 }).n++; months[k].rp += rupiah(o.harga); });
    dls.forEach((d) => { const k = d.day.slice(0, 7); (months[k] = months[k] || { n: 0, rp: 0, dl: 0 }).dl += d.n; });
    const mk = Object.keys(months).filter(Boolean).sort();
    const b0 = b.r;
    mk.forEach((k, i) => {
      const z = i % 2 === 1, [y, m] = k.split('-').map(Number), v = months[k];
      b.set(b.r, 0, i + 1, z ? S.numZ : S.num); b.set(b.r, 1, `${BULAN[m - 1]} ${y}`, z ? S.textZ : S.text);
      b.set(b.r, 2, v.n, z ? S.numZ : S.num); b.set(b.r, 3, v.rp, z ? S.moneyZ : S.money); b.set(b.r, 4, v.dl, z ? S.numZ : S.num);
      b.heights[b.r] = 18; b.r++;
    });
    if (!mk.length) { b.merge(b.r, 0, 4, 'Belum ada data', S.text); b.r++; }
    b.set(b.r, 0, '', S.totLabel); b.set(b.r, 1, 'Total', S.totLabel);
    b.set(b.r, 2, mk.length ? { f: `SUM(C${b0 + 1}:C${b.r})` } : 0, S.totNum);
    b.set(b.r, 3, mk.length ? { f: `SUM(D${b0 + 1}:D${b.r})` } : 0, S.totMoney);
    b.set(b.r, 4, mk.length ? { f: `SUM(E${b0 + 1}:E${b.r})` } : 0, S.totNum); b.heights[b.r] = 22; b.r++;
    b.footer(company);

    // 4. Unduhan harian
    const u = new Sheet('Unduhan Harian', [6, 16, 16]);
    u.head('UNDUHAN APK HARIAN', sub, printed);
    u.header(['No', 'Tanggal', 'Unduhan']);
    const u0 = u.r;
    dls.forEach((d, i) => {
      const z = i % 2 === 1;
      u.set(u.r, 0, i + 1, z ? S.numZ : S.num); u.set(u.r, 1, serial(d.day), z ? S.dateZ : S.date); u.set(u.r, 2, d.n, z ? S.numZ : S.num);
      u.r++;
    });
    if (!dls.length) { u.merge(u.r, 0, 2, 'Belum ada unduhan', S.text); u.r++; }
    u.set(u.r, 0, '', S.totLabel); u.set(u.r, 1, 'Total', S.totLabel);
    u.set(u.r, 2, dls.length ? { f: `SUM(C${u0 + 1}:C${u.r})` } : 0, S.totNum); u.heights[u.r] = 22; u.r++;
    u.footer(company);

    const sheets = [r, p, b, u];
    const files = [
      ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
      ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES],
      ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s.xml()]),
    ];
    return zip(files);
  }

  window.KKLaporan = { build };
})();

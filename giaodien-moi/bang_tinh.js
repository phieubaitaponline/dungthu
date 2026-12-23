/* Đọc file báo cáo dùng thử (Google Sheet đã chia sẻ "Bất kỳ ai có link – Người xem") – CHỈ ĐỌC, không gửi gì vào file.
   Danh sách trang lấy từ /htmlview (trang ẩn không có), dữ liệu từng trang lấy từ /htmlview/sheet?gid=… (giữ đúng chữ hiển thị). */
'use strict';
window.DT_FILE = {
  th: { id: '1mHbf0nS8DeCVGgmeQuAPWKH2qGlW22cf90AKW-iK49M', ten: 'Tiểu học', phu: 'Lớp 1 – 5', lop: [1, 5] },
  thcs: { id: '1AnuscTMS3-1bN94Eymkiay0HauWETgkOM1wVFqwYQ5Y', ten: 'THCS – THPT', phu: 'Lớp 6 – 12', lop: [6, 12] }
};
window.DT_DAT_MUA = 'https://phieubaitaponline.github.io/#mua';
(function () {
  const boNho = {};
  function giaiMa(s) { try { return JSON.parse('"' + s.replace(/\\x([0-9a-fA-F]{2})/g, '\\u00$1') + '"'); } catch (e) { return s; } }
  async function layChu(url) {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw new Error('Không đọc được file báo cáo (' + r.status + ')');
    return r.text();
  }
  async function dsTrang(id, moi) {
    const k = 'ds|' + id;
    if (!moi && boNho[k]) return boNho[k];
    const t = await layChu('https://docs.google.com/spreadsheets/d/' + id + '/htmlview?v=' + Date.now());
    const re = /items\.push\(\{name: "((?:[^"\\]|\\.)*)", pageUrl: "[^"]*", gid: "(-?\d+)"/g;
    const out = []; let m;
    while ((m = re.exec(t))) out.push({ ten: giaiMa(m[1]).normalize('NFC'), gid: m[2] });
    if (!out.length) throw new Error('File báo cáo chưa mở quyền xem.');
    return (boNho[k] = out);
  }
  function docCsv(t) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function docHtml(t) {
    const d = new DOMParser().parseFromString(t, 'text/html');
    // trang dài bị Google chia thành nhiều bảng 200 dòng: ghép tất cả
    let bang = Array.from(d.querySelectorAll('table.waffle'));
    if (!bang.length) bang = Array.from(d.querySelectorAll('table')).slice(0, 1);
    if (!bang.length) throw new Error('Không đọc được trang trong file báo cáo.');
    return bang.flatMap(b => Array.from(b.querySelectorAll('tbody tr'))).map(tr => {
      const r = [];
      Array.from(tr.children).forEach(o => {
        if (o.tagName !== 'TD') return;
        r.push((o.textContent || '').replace(/\u00a0/g, ' ').normalize('NFC'));
        for (let i = 1; i < (+o.getAttribute('colspan') || 1); i++) r.push('');
      });
      return r;
    });
  }
  async function trang(id, gid, moi) {
    const k = 'csv|' + id + '|' + gid;
    if (!moi && boNho[k]) return boNho[k];
    // /htmlview/sheet: đúng chữ hiển thị của mọi ô (file tắt quyền tải xuống vẫn đọc được; /export bị chặn)
    const t = await layChu('https://docs.google.com/spreadsheets/d/' + id + '/htmlview/sheet?headers=false&gid=' + gid + '&v=' + Date.now());
    return (boNho[k] = docHtml(t));
  }
  async function nhieuTrang(id, ds, moi, moiXong, song) {   // ds: [{ten,gid}] → {ten: rows}
    const kq = {}, hang = ds.slice(); let xong = 0;
    async function chay() {
      while (hang.length) {
        const x = hang.shift();
        try { kq[x.ten] = await trang(id, x.gid, moi); } catch (e) { kq[x.ten] = null; }
        xong++; if (moiXong) moiXong(xong, ds.length, x.ten);
      }
    }
    await Promise.all(Array.from({ length: song || 6 }, chay));
    return kq;
  }
  window.DT_BANG = { dsTrang, trang, nhieuTrang, docCsv, docHtml };
})();

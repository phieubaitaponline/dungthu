/* BẢN DÙNG THỬ 20/12/2026 – đọc thẳng 2 file báo cáo dùng thử (chỉ đọc, qua bang_tinh.js), không qua cầu nối, không cần mã.
   Thay taiTatCa / luuDuLieu của core.js (khai báo lại – tệp này nạp SAU core.js). Dữ liệu dựng đúng khuôn của cầu nối (docBo):
   bai: [tab, tên, loại, link, stt, số câu, nNB, nTH, nVD]; luot: [lúc ISO, lớp, họ tên, tab, điểm, đúng, đúng lần 1, tổng câu, giây,
   đã nộp 1/0, số câu đã làm, mã lượt, lần, NB, TH, VD, chuỗi từng câu (1 / 2 / 0 / -)]. Mỗi môn – lớp = 1 "bộ". */
'use strict';
const DT_KHONG_BAI = ['Link bài tập', 'Thống kê', 'Tổng hợp', 'Các lần làm', 'Hàng đợi'];
const DT_TEN_MON = { Toan: 'Toán', TiengViet: 'Tiếng Việt', TiengAnh: 'Tiếng Anh', NguVan: 'Ngữ văn', KhoaHoc: 'Khoa học', LSDL: 'Lịch sử và Địa lí',
  TinHoc: 'Tin học', TNXH: 'Tự nhiên và Xã hội', KHTN: 'KHTN', VatLi: 'Vật lí', HoaHoc: 'Hoá học', SinhHoc: 'Sinh học', LichSu: 'Lịch sử', DiaLi: 'Địa lí', DiaLy: 'Địa lí' };
function dtMon(tab) { const m = String(tab).match(/^([A-Za-z]+?)(\d+)_/); return m && DT_TEN_MON[m[1]] ? { ma: m[1] + m[2], mon: DT_TEN_MON[m[1]] + ' ' + m[2], lop: +m[2] } : null; }
function dtSo(x) {
  const s = String(x == null ? '' : x).trim().replace(/\s/g, ''); if (!s) return 0;
  const n = Number(s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : /^-?\d+\.\d{1,2}$/.test(s) ? s : s.replace(/\./g, ''));
  return isNaN(n) ? 0 : n;
}
function dtGiay(x) { const s = String(x == null ? '' : x).trim(), m = s.match(/^(\d+)\s*p\s*(\d+)\s*s$/i); return m ? +m[1] * 60 + +m[2] : Math.round(dtSo(s) * 60); }
function dtNgay(x) {
  const m = String(x || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/); if (!m) return '';
  const p = n => ('0' + (n || 0)).slice(-2);
  return m[3] + '-' + p(m[2]) + '-' + p(m[1]) + 'T' + p(m[4]) + ':' + p(m[5]) + ':' + p(m[6]);
}
function dtMaCau(x) { const t = String(x == null ? '' : x).trim(); return t === 'Đ' ? '1' : t === 'Đ2' ? '2' : t === 'S' ? '0' : '-'; }

async function dtDocFile(f, moi, bao) {
  const ds = await DT_BANG.dsTrang(f.id, moi);
  const trongCap = t => { const m = dtMon(t); return m && m.lop >= f.lop[0] && m.lop <= f.lop[1]; };
  const can = ds.filter(x => x.ten === 'Tổng hợp' || x.ten === 'Link bài tập' || (DT_KHONG_BAI.indexOf(x.ten) < 0 && trongCap(x.ten)));
  const v = await DT_BANG.nhieuTrang(f.id, can, moi, bao, 6);
  const bo = {};   // ma môn → {bai:[], viTri:{}, luot:[]}
  const lay = tab => { const m = dtMon(tab); if (!m) return null; return bo[m.ma] || (bo[m.ma] = Object.assign(m, { bai: [], viTri: {}, luot: [] })); };
  // Link bài tập: thứ tự + tên bài
  const lk = v['Link bài tập'] || [];
  let hd = -1; for (let i = 0; i < Math.min(lk.length, 10); i++) { const r = lk[i] || []; if (r.some(x => /^Link/i.test(x)) && r.some(x => /^(Trang kết quả|Tên bài)/i.test(x))) { hd = i; break; } }
  if (hd >= 0) {
    const h = lk[hd], cot = re => h.findIndex(x => re.test(x));
    const cStt = cot(/^(STT|Bài)$/i), cTen = cot(/^Tên bài/i), cLoai = cot(/^Loại/i), cLink = cot(/^Link/i), cTab = cot(/^Trang kết quả/i);
    lk.slice(hd + 1).forEach(r => {
      const tab = cTab >= 0 ? String(r[cTab] || '').trim() : '';
      if (!tab || !trongCap(tab)) return;
      const B = lay(tab); if (!B || B.viTri[tab] != null) return;
      B.viTri[tab] = B.bai.length;
      B.bai.push([tab, String(cTen >= 0 ? r[cTen] || '' : ''), String(cLoai >= 0 ? r[cLoai] || '' : ''), String(cLink >= 0 ? r[cLink] || '' : ''), Number(cStt >= 0 ? r[cStt] : 0) || B.bai.length + 1, 0, 0, 0, 0]);
    });
  }
  // trang từng bài: kết quả từng câu + 3 mức
  const chiTiet = {};
  can.forEach(x => {
    const t = x.ten; if (DT_KHONG_BAI.indexOf(t) >= 0) return;
    const rows = v[t] || []; if (rows.length < 1) return;
    const h = rows[0], c1 = h.indexOf('C1'); if (c1 < 0) return;
    let n = 0; while (h[c1 + n] === 'C' + (n + 1)) n++;
    const iMuc = ['Nhận biết', 'Thông hiểu', 'Vận dụng'].map(p => h.findIndex(y => String(y).indexOf(p) === 0));
    const soMuc = iMuc.map(i => i < 0 ? 0 : (Number((String(h[i]).match(/\((\d+)/) || [])[1]) || 0));
    const iMa = h.indexOf('Mã lượt làm');
    const B = lay(t); if (!B) return;
    if (B.viTri[t] == null) { B.viTri[t] = B.bai.length; B.bai.push([t, '', '', '', 9999, 0, 0, 0, 0]); }
    const b = B.bai[B.viTri[t]]; b[5] = n; b[6] = soMuc[0]; b[7] = soMuc[1]; b[8] = soMuc[2];
    rows.slice(1).forEach(r => {
      const id = iMa >= 0 ? String(r[iMa] || '') : ''; if (!id) return;
      chiTiet[id] = { ans: r.slice(c1, c1 + n).map(dtMaCau).join(''), muc: iMuc.map(i => i < 0 || r[i] === '' || r[i] == null ? '' : dtSo(r[i])) };
    });
  });
  // Tổng hợp (14 cột)
  (v['Tổng hợp'] || []).slice(1).forEach(r => {
    if (!String(r[2] || '').trim() || !r[3]) return;
    const tab = String(r[3]).trim(); if (!trongCap(tab)) return;
    const B = lay(tab); if (!B) return;
    const id = String(r[12] || ''), ct = (id && chiTiet[id]) || null;
    if (B.viTri[tab] == null) { B.viTri[tab] = B.bai.length; B.bai.push([tab, '', '', '', 9999, 0, 0, 0, 0]); }
    const b = B.bai[B.viTri[tab]]; if (!b[1] && r[4]) b[1] = String(r[4]);
    B.luot.push([dtNgay(r[0]), String(r[1] || ''), String(r[2] || ''), tab, dtSo(r[5]), dtSo(r[6]), dtSo(r[7]), dtSo(r[8]), dtGiay(r[9]),
      String(r[10] || 'Đã nộp').trim() === 'Đang làm' ? 0 : 1, dtSo(r[11]), id, dtSo(r[13]) || 1,
      ct ? ct.muc[0] : '', ct ? ct.muc[1] : '', ct ? ct.muc[2] : '', ct ? ct.ans : '']);
  });
  return Object.values(bo).filter(B => B.bai.length);
}

async function taiTatCa(moi) {
  const box = $('#loading'); box.classList.remove('hidden');
  const files = Object.values(window.DT_FILE), loi = [], sets = [];
  const tien = {}, cap = (k, a, b, t) => {
    tien[k] = [a, b]; const x = Object.values(tien).reduce((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
    $('#ld-bar').style.width = pct(x[0], x[1]) + '%'; $('#ld-t').textContent = 'Đã đọc ' + x[0] + '/' + x[1] + ' trang' + (t ? ' (' + t + ')' : '');
  };
  $('#ld-t').textContent = 'Đang mở 2 file báo cáo dùng thử (Tiểu học · THCS – THPT)…';
  await Promise.all(files.map(async (f, i) => {
    try { (await dtDocFile(f, moi, (a, b, t) => cap(i, a, b, t))).forEach(B => sets.push({ ma: B.ma, mon: B.mon, lop: B.lop, file: f.id, data: { ok: true, bai: B.bai, luot: B.luot } })); }
    catch (e) { loi.push(f.ten + ': ' + e.message); }
  }));
  const thuTuMon = m => ['Toán', 'Tiếng Việt', 'Ngữ văn', 'Tiếng Anh'].findIndex(x => m.indexOf(x) === 0) + 1 || 9;
  Q.sets = sets.sort((a, b) => a.lop - b.lop || thuTuMon(a.mon) - thuTuMon(b.mon) || a.mon.localeCompare(b.mon, 'vi'));
  box.classList.add('hidden');
  if (loi.length) toast('Chưa đọc được: ' + loi.join('; '), 6000);
  Q.lastLoad = new Date();
  dungDuLieu();
}

// Lưu nhận xét / gộp tên… chỉ trên máy này (bản dùng thử không có tài khoản)
async function luuDuLieu(loai, khoa, duLieu) {
  Q.luu[loai] = Q.luu[loai] || {};
  if (duLieu == null) delete Q.luu[loai][khoa]; else Q.luu[loai][khoa] = duLieu;
  try { localStorage.setItem('dt_bc_luu', JSON.stringify(Q.luu)); } catch (e) { }
  toast('Đã lưu trên máy này (bản dùng thử)');
}

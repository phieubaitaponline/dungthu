/* Khởi động: đăng nhập, khung trang, chuyển màn hình */
'use strict';
const LINK_DAT_HANG = window.DT_DAT_MUA || 'https://phieubaitaponline.github.io/#mua';   // BẢN DÙNG THỬ 20/12/2026
const MENU = [
  ['Báo cáo'], ['tongquan'], ['ketqua'], ['lop'], ['hocsinh'], ['cauhoi'],
  ['Nhận xét'], ['nhanxet']
];

document.addEventListener('DOMContentLoaded', khoiDong);

function khoiDong() {
  document.title = 'Báo cáo chi tiết – Bản dùng thử – Phiếu bài tập Online';
  Q.gv = 'dungthu'; Q.k = '';
  Q.info = { ten: 'Bản dùng thử', truong: 'Phiếu bài tập Online' };
  let luu = {}; try { luu = JSON.parse(localStorage.getItem('dt_bc_luu') || '{}'); } catch (e) { }
  Q.luu = luu; ['danhsach', 'giaobai', 'gopten', 'an', 'nhanxet', 'caidat'].forEach(x => Q.luu[x] = Q.luu[x] || {});
  Q.sets = [];
  try { Q.f = Object.assign({}, F0, JSON.parse(sessionStorage.getItem('ql_f_' + Q.gv) || '{}')); } catch (e) { Q.f = Object.assign({}, F0); }
  veKhung();
  chartDefaults();
  taiTatCa(false).then(() => {
    if (!Q.sets.some(s => s.data)) toast('Chưa tải được dữ liệu – thử bấm "Làm mới".', 6000);
    veWho();
    dieuHuong();
  });
}
function veWho() {
  const w = $('#who'); if (!w) return;
  w.innerHTML = `<b>Bản dùng thử</b><span>Kết quả làm thử của mọi môn</span><br><span>${Q.sets.filter(s => s.data).length} môn có kết quả</span>`;
}

function veKhung() {
  document.body.innerHTML = `
  <div class="mtop"><button class="menu" id="m-open" aria-label="Mở menu">☰</button><b id="m-title"></b><a class="btn sm dathang" href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt mua</a></div>
  <div class="dt-chim" aria-hidden="true"></div>
  <div class="dt-bang"><span class="dt-tem">DÙNG THỬ · CHƯA THANH TOÁN</span> Báo cáo mẫu từ kết quả làm thử – mua bộ để có báo cáo riêng cho lớp mình. <a href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt mua</a></div>
  <div class="app">
    <aside class="side" id="side">
      <a class="ve-dt" href="../">← Trang dùng thử</a><div class="who" id="who"><b>Bản dùng thử</b><span>Đang tải kết quả…</span></div>
      <nav class="nav">${MENU.map(m => m.length === 1 && !VIEWS[m[0]] ? `<div class="grp">${esc(m[0])}</div>` : `<a href="#${m[0]}" data-v="${m[0]}"><span class="ic">${VIEWS[m[0]].ic}</span>${esc(VIEWS[m[0]].ten)}</a>`).join('')}</nav>
      <div class="foot"><a class="btn dathang side-dh" href="${LINK_DAT_HANG}" target="_blank" rel="noopener">🛒 Đặt mua bộ đầy đủ</a><div id="capnhat"></div><div class="actions" style="margin-top:8px"><button class="btn sm" id="lam-moi">⟳ Làm mới</button><a class="btn sm" href="../">Thoát</a></div></div>
    </aside>
    <main class="main">
      <div class="topbar"><div><h2 id="v-title"></h2><div class="sub" id="v-sub"></div></div>
        <div class="actions"><div class="actions" id="v-exp"><button class="btn" id="x-pdf">⬇ PDF</button><button class="btn" id="x-word">⬇ Word</button><button class="btn" id="x-xls">⬇ Excel</button></div><a class="btn dathang top-dh" href="${LINK_DAT_HANG}" target="_blank" rel="noopener" title="Mở trang bán hàng để đặt mua bộ phiếu">🛒 Đặt mua</a></div></div>
      <div id="v-top"></div><div id="v-body"></div><div id="v-extra"></div>
    </main>
  </div>
  <div class="loading hidden" id="loading"><div class="lb"><b>Đang đọc file báo cáo dùng thử…</b><div class="bar"><i id="ld-bar" style="width:0"></i></div><div class="cap" id="ld-t" style="font-size:13px;color:var(--ink2)"></div></div></div>`;
  window.addEventListener('hashchange', dieuHuong);
  $('#m-open').onclick = () => { $('#side').classList.add('open'); const s = document.createElement('div'); s.className = 'scrim'; s.onclick = dongMenu; document.body.appendChild(s); };
  $('#lam-moi').onclick = async () => { await taiTatCa(true); veLai(); };
  $('#x-pdf').onclick = () => xuatPDF();
  $('#x-word').onclick = () => xuatWord().catch(e => toast('Lỗi tạo Word: ' + e.message, 5000));
  $('#x-xls').onclick = () => xuatExcel().catch(e => toast('Lỗi tạo Excel: ' + e.message, 5000));
}
function dongMenu() { $('#side').classList.remove('open'); const s = $('.scrim'); if (s) s.remove(); }

function dieuHuong() {
  const h = location.hash.replace(/^#/, '').split('/');
  Q.view = VIEWS[h[0]] ? h[0] : 'tongquan';
  Q.arg = h.slice(1).join('/');
  dongMenu();
  veLai();
  window.scrollTo(0, 0);
}

function veLai() {
  const v = VIEWS[Q.view];
  let r;
  try { r = v.render(Q.arg); }
  catch (e) { console.error(e); r = { title: v.ten, blocks: [{ t: 'note', html: 'Có lỗi khi dựng báo cáo: ' + esc(e.message) }] }; }
  Q.report = r;
  $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.v === Q.view));
  $('#v-title').textContent = r.title; $('#m-title').textContent = r.title;
  $('#v-sub').textContent = r.sub || '';
  $('#v-exp').classList.toggle('hidden', !!r.noExport);
  $('#v-top').innerHTML = r.top || '';
  veKhoi(r.blocks || [], $('#v-body'));
  $('#v-extra').innerHTML = r.extraHTML || '';
  if ($('#filters')) { const fn = () => { if (r.onFilter) r.onFilter(); veLai(); }; fn.giuLop = r.giuLop; ganLoc(fn); }
  if (r.bind) r.bind();
  const c = $('#capnhat'); if (c && Q.lastLoad) c.textContent = 'Cập nhật lúc ' + p2(Q.lastLoad.getHours()) + ':' + p2(Q.lastLoad.getMinutes()) + ' ' + dstr(Q.lastLoad);
}

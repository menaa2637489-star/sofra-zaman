/* لوحة الحجوزات - بتتكلم مع /api/reservations على السيرفر */

const $ = (s) => document.querySelector(s);
const KEY_STORE = 'sofra-admin-key';
let key = sessionStorage.getItem(KEY_STORE) || '';

const STATUS_LABEL = { new: 'جديد', confirmed: 'متأكد', cancelled: 'ملغي' };

function esc(text) {
  return String(text == null ? '' : text).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function showLogin(show, message) {
  $('#login').hidden = !show;
  $('#panel').hidden = show;
  $('#logout').hidden = show;
  $('#loginMsg').textContent = message || '';
}

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' });
  } catch (err) {
    return iso;
  }
}

async function api(path, options) {
  const res = await fetch(path, Object.assign({ headers: { 'x-admin-key': key } }, options || {}));
  if (res.status === 401) {
    key = '';
    sessionStorage.removeItem(KEY_STORE);
    showLogin(true, 'المفتاح مش صح، جربي تاني.');
    throw new Error('unauthorized');
  }
  return res;
}

function render(list) {
  const rows = $('#rows');
  rows.innerHTML = list.map((b) => `
    <tr>
      <td>${esc(fmtDate(b.createdAt))}</td>
      <td>${esc(b.name)}</td>
      <td><a class="tel" href="tel:${esc(b.phone)}">${esc(b.phone)}</a></td>
      <td>${esc(b.date)}</td>
      <td>${esc(b.guests)}</td>
      <td class="note">${esc(b.note || '-')}</td>
      <td><span class="tag ${esc(b.status)}">${STATUS_LABEL[b.status] || esc(b.status)}</span></td>
      <td class="actions">
        ${b.status !== 'confirmed' ? `<button class="btn sm ok" data-act="confirmed" data-id="${esc(b.id)}">تأكيد</button>` : ''}
        ${b.status !== 'cancelled' ? `<button class="btn sm" data-act="cancelled" data-id="${esc(b.id)}">إلغاء</button>` : ''}
        <button class="btn sm danger" data-act="delete" data-id="${esc(b.id)}">حذف</button>
      </td>
    </tr>`).join('');

  $('#empty').hidden = list.length > 0;

  const counts = { all: list.length, new: 0, confirmed: 0, cancelled: 0 };
  list.forEach((b) => { if (counts[b.status] != null) counts[b.status] += 1; });
  $('#counts').innerHTML = `
    <div><b>${counts.all}</b><span>كل الحجوزات</span></div>
    <div><b>${counts.new}</b><span>جديد</span></div>
    <div><b>${counts.confirmed}</b><span>متأكد</span></div>
    <div><b>${counts.cancelled}</b><span>ملغي</span></div>`;
}

async function load() {
  if (!key) return showLogin(true);
  try {
    const res = await api('/api/reservations');
    if (!res.ok) throw new Error('failed');
    const data = await res.json();
    showLogin(false);
    render(data.reservations || []);
    $('#csv').href = '/api/reservations.csv?key=' + encodeURIComponent(key);
  } catch (err) {
    if (err.message !== 'unauthorized') showLogin(true, 'مش قادرين نجيب الحجوزات، جربي تاني.');
  }
}

$('#loginForm').onsubmit = (e) => {
  e.preventDefault();
  key = $('#keyInput').value.trim();
  sessionStorage.setItem(KEY_STORE, key);
  $('#loginMsg').textContent = '';
  load();
};

$('#logout').onclick = () => {
  key = '';
  sessionStorage.removeItem(KEY_STORE);
  $('#keyInput').value = '';
  showLogin(true);
};

$('#rows').onclick = async (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.dataset.id;
  const act = btn.dataset.act;
  if (act === 'delete' && !confirm('تحذف الحجز ده نهائي؟')) return;

  try {
    const res = act === 'delete'
      ? await api('/api/reservations/' + id, { method: 'DELETE' })
      : await api('/api/reservations/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
        body: JSON.stringify({ status: act })
      });
    if (!res.ok) throw new Error('failed');
    await load();
  } catch (err) {
    if (err.message !== 'unauthorized') $('#panelMsg').textContent = 'العملية ماحصلتش، جربي تاني.';
  }
};

load();

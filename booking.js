/* صفحة الحجز: الفورم بيبعت للسيرفر ويحفظ الحجز */

const form = document.getElementById('form');
const msg = document.getElementById('msg');
const submitBtn = form.querySelector('button[type=submit]');
const dateInput = form.querySelector('input[type=date]');

function minDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
dateInput.min = minDate();

function showMsg(kind, text) {
  msg.className = 'msg ' + kind;
  msg.textContent = text;
}

form.onsubmit = async (e) => {
  e.preventDefault();
  form.querySelectorAll('.bad').forEach((el) => el.classList.remove('bad'));
  showMsg('', '');

  const data = {
    name: form.elements.name.value.trim(),
    phone: form.elements.phone.value.trim(),
    date: form.elements.date.value,
    guests: form.elements.guests.value,
    note: form.elements.note.value.trim()
  };

  let ok = true;
  if (data.name.length < 2) { form.elements.name.classList.add('bad'); ok = false; }
  if (data.phone.replace(/\D/g, '').length < 8) { form.elements.phone.classList.add('bad'); ok = false; }
  if (!data.date) { form.elements.date.classList.add('bad'); ok = false; }
  if (!ok) {
    showMsg('err', SITE.t('Please fill in all fields.', 'من فضلك املأ كل الحقول.'));
    return;
  }

  submitBtn.disabled = true;
  const label = submitBtn.textContent;
  submitBtn.textContent = SITE.t('Sending...', 'بيتبعت...');

  const result = await SITE.postJson('/api/reservations', data).catch(() => ({ ok: false, status: 0, body: {} }));

  if (result.ok) {
    showMsg('ok', SITE.t('Request received. We will confirm on WhatsApp shortly. Booking ref: ' + result.body.id,
      'تم استلام طلبك، هنأكد معاك على واتساب قريب. رقم الحجز: ' + result.body.id));
    form.reset();
    dateInput.min = minDate();
  } else if (result.status === 429) {
    showMsg('err', SITE.t('Too many requests. Please try again later.', 'محاولات كتير، جربي تاني بعد شوية.'));
  } else if (result.body && result.body.errors) {
    const first = Object.keys(result.body.errors)[0];
    const text = result.body.errors[first];
    showMsg('err', text[SITE.lang] || text.en);
    Object.keys(result.body.errors).forEach((n) => { if (form.elements[n]) form.elements[n].classList.add('bad'); });
  } else {
    showMsg('err', SITE.t('Something went wrong. Please try again.', 'حصلت مشكلة، جربي تاني.'));
  }

  submitBtn.disabled = false;
  submitBtn.textContent = label;
};

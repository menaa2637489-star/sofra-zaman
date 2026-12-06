/* Sofra Zaman - shared front-end code: language, navigation, helpers */

const SITE = { lang: 'en', hooks: [] };
window.SITE = SITE;

SITE.t = (en, ar) => (SITE.lang === 'ar' ? ar : en);

function applyLang(l) {
  SITE.lang = l;
  const h = document.documentElement;
  h.lang = l;
  h.dir = l === 'ar' ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-en]').forEach((el) => {
    el.textContent = el.dataset[l] || el.dataset.en;
  });

  const btn = document.getElementById('lang');
  if (btn) btn.textContent = l === 'ar' ? 'English' : 'عربي';

  if (h.dataset.titleEn && h.dataset.titleAr) {
    document.title = l === 'ar' ? h.dataset.titleAr : h.dataset.titleEn;
  }

  localStorage.setItem('lang', l);
  SITE.hooks.forEach((fn) => fn(l));
}

SITE.setLang = applyLang;

/* --- language button --- */
const langBtn = document.getElementById('lang');
if (langBtn) langBtn.onclick = () => applyLang(SITE.lang === 'en' ? 'ar' : 'en');

/* --- mobile menu --- */
const burger = document.getElementById('burger');
const links = document.getElementById('links');
if (burger && links) {
  burger.onclick = () => links.classList.toggle('open');
  links.onclick = (e) => { if (e.target.tagName === 'A') links.classList.remove('open'); };
}

/* --- sticky header: only the home page starts transparent --- */
const navBar = document.getElementById('nav');
if (navBar) {
  if (document.querySelector('.hero')) {
    const onScroll = () => navBar.classList.toggle('solid', window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    onScroll();
  } else {
    navBar.classList.add('solid');
  }
}

/* --- small helper used by the forms --- */
SITE.postJson = async (url, data) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok && body.ok, status: res.status, body };
};

applyLang(localStorage.getItem('lang') || 'en');

/* الصفحة الرئيسية: أشهر الأطباق بتيجي من /api/menu */

let featuredItems = [];
let currency = { en: 'EGP', ar: 'ج.م' };

function renderFeatured() {
  const box = document.getElementById('featured');
  if (!box) return;
  if (!featuredItems.length) return;
  box.innerHTML = featuredItems.map((it) => `
    <article class="feat">
      <div class="dot" aria-hidden="true"></div>
      <h3>${SITE.lang === 'ar' ? it.ar : it.en}</h3>
      <span class="price">${it.price} ${currency[SITE.lang] || 'EGP'}</span>
      <p>${SITE.lang === 'ar' ? it.descAr : it.descEn}</p>
    </article>`).join('');
}

async function loadFeatured() {
  const box = document.getElementById('featured');
  try {
    const res = await fetch('/api/menu', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('menu failed');
    const menu = await res.json();
    currency = menu.currency || currency;
    const all = (menu.categories || []).reduce((acc, c) => acc.concat(c.items || []), []);
    const marked = all.filter((it) => it.featured);
    featuredItems = marked.length >= 3 ? marked.slice(0, 4) : all.slice(0, 4);
    renderFeatured();
  } catch (err) {
    if (box) {
      box.innerHTML = `<p class="loading">${SITE.t('The menu is loading from the server. Make sure the server is running.', 'المنيو بيتم تحميله من السيرفر. اتأكدي إن السيرفر شغال.')}</p>`;
    }
  }
}

SITE.hooks.push(renderFeatured);
loadFeatured();

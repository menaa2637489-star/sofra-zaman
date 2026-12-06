/* صفحة المنيو: الأقسام والأصناف بتيجي من /api/menu */

const FALLBACK_MENU = {
  currency: { en: 'EGP', ar: 'ج.م' },
  categories: [
    { id: 'starters', en: 'Starters', ar: 'المقبلات', items: [
      { en: 'Baba Ghanoush', ar: 'بابا غنوج', descEn: 'Smoky grilled aubergine, tahini, pomegranate', descAr: 'باذنجان مشوي بالطحينة ورمان', price: 75 },
      { en: 'Fattoush', ar: 'فتوش', descEn: 'Crisp greens, sumac, toasted pita', descAr: 'خضار مقرمشة وسماق وعيش محمّص', price: 70 },
      { en: 'Stuffed Vine Leaves', ar: 'ورق عنب', descEn: 'Rice and herbs, slow-cooked', descAr: 'أرز بالأعشاب متسبّك على نار هادية', price: 95 },
      { en: 'Lentil Soup', ar: 'شوربة عدس', descEn: 'Cumin, lemon, fried onion', descAr: 'كمون وليمون وبصل محمّر', price: 55 }
    ] },
    { id: 'mains', en: 'Mains', ar: 'الأطباق الرئيسية', items: [
      { en: 'Kofta Platter', ar: 'طبق كفتة', descEn: 'Grilled beef kofta, rice, grilled tomato', descAr: 'كفتة مشوية مع أرز وطماطم مشوية', price: 210 },
      { en: 'Molokhia with Chicken', ar: 'ملوخية بالفراخ', descEn: "Garlic ta'liya, rice, fresh bread", descAr: 'بتقلية الثوم مع أرز وعيش طازج', price: 185 },
      { en: 'Lamb Fattah', ar: 'فتّة ضاني', descEn: 'Rice, crisp bread, tomato and garlic sauce', descAr: 'أرز وعيش مقرمش وصلصة طماطم وثوم', price: 320 },
      { en: 'Koshary Sofra', ar: 'كشري سفرة', descEn: 'Our house recipe, spicy or mild', descAr: 'وصفتنا الخاصة، حار أو عادي', price: 90 }
    ] },
    { id: 'desserts', en: 'Desserts', ar: 'الحلويات', items: [
      { en: 'Om Ali', ar: 'أم علي', descEn: 'Warm puff pastry, milk, nuts', descAr: 'عجين مورّق بالحليب والمكسرات', price: 85 },
      { en: 'Basbousa', ar: 'بسبوسة', descEn: 'Semolina cake with orange syrup', descAr: 'سميد بشربات البرتقال', price: 65 },
      { en: 'Rice Pudding', ar: 'رز بلبن', descEn: 'Vanilla, cinnamon, clay pot', descAr: 'فانيليا وقرفة في طاجن فخار', price: 60 },
      { en: 'Mint Tea', ar: 'شاي بالنعناع', descEn: 'Fresh mint, pot for two', descAr: 'نعناع طازج، براد لشخصين', price: 40 }
    ] }
  ]
};

let menu = FALLBACK_MENU;
let cat = FALLBACK_MENU.categories[0].id;

function renderTabs() {
  const box = document.getElementById('tabs');
  if (!box) return;
  box.innerHTML = menu.categories
    .map((c) => `<button class="tab${c.id === cat ? ' active' : ''}" data-cat="${c.id}">${c[SITE.lang] || c.en}</button>`)
    .join('');
}

function renderMenu() {
  const grid = document.getElementById('menuGrid');
  if (!grid) return;
  const group = menu.categories.find((c) => c.id === cat) || menu.categories[0];
  if (!group) { grid.innerHTML = ''; return; }
  const cur = (menu.currency && menu.currency[SITE.lang]) || 'EGP';
  grid.innerHTML = group.items.map((it) => `
    <article class="item">
      <div class="top">
        <h3>${SITE.lang === 'ar' ? it.ar : it.en}</h3>
        <span class="price">${it.price} ${cur}</span>
      </div>
      <p>${SITE.lang === 'ar' ? it.descAr : it.descEn}</p>
    </article>`).join('');
}

function renderAll() {
  renderTabs();
  renderMenu();
}

async function loadMenu() {
  try {
    const res = await fetch('/api/menu', { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('menu failed');
    const data = await res.json();
    if (data && Array.isArray(data.categories) && data.categories.length) {
      menu = data;
      cat = menu.categories[0].id;
    }
  } catch (err) {
    menu = FALLBACK_MENU;
  }
  renderAll();
}

document.getElementById('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('.tab');
  if (!b) return;
  cat = b.dataset.cat;
  renderAll();
});

SITE.hooks.push(renderAll);
loadMenu();

# سفرة زمان — موقع كامل (Front + Back)

الموقع بقى مشروع كامل: واجهة (HTML/CSS/JS) + سيرفر Node.js بيقدّم المنيو، بيحفظ الحجوزات، وفيه لوحة إدارة تشوفي منها الحجوزات.

**مفيش أي مكتبات خارجية** — يعني مفيش `npm install`. المطلوب بس إن Node.js يكون متسطّب.

## الملفات

| الملف | إيه ده |
|---|---|
| `server.js` | السيرفر: بيقدّم الصفحات + الـ API + بيحفظ الحجوزات |
| `public/index.html` | الرئيسية |
| `public/menu.html` | المنيو (صفحة لوحدها) |
| `public/booking.html` | الحجز (صفحة لوحدها) |
| `public/about.html` | حكايتنا والفريق |
| `public/gallery.html` | الأجواء |
| `public/contact.html` | التواصل |
| `public/style.css` | التصميم |
| `public/app.js` + `menu.js` + `booking.js` + `home.js` | اللغة والمنيو والحجز |
| `public/admin.html` | لوحة الإدارة (الحجوزات) |
| `data/menu.json` | المنيو — عدّلي الأصناف والأسعار من هنا |
| `data/reservations.json` | الحجوزات (الملف بيتحدّث لوحده) |
| `start.bat` | تشغيل بكليك واحدة على ويندوز |
| `start.sh` | تشغيل على لينكس/ماك |

## التشغيل على جهازك

1. نزّلي Node.js من <https://nodejs.org> (نسخة LTS) وسطّبيها.
2. افتحي فولدر المشروع ودوسي دبل كليك على **start.bat**.
   (أو من التيرمنال: `node server.js`)
3. افتحي المتصفح على <http://localhost:3000>
4. لوحة الإدارة: <http://localhost:3000/admin.html>
   المفتاح الافتراضي: `sofra-admin-2026`
5. لإيقاف السيرفر: اقفلي نافذة الأوامر.

## الـ API

| الطلب | الوظيفة |
|---|---|
| `GET /api/menu` | بيرجّع المنيو من `data/menu.json` |
| `POST /api/reservations` | يستقبل حجز جديد (اسم، موبايل، تاريخ، عدد، ملاحظات) |
| `GET /api/reservations` | كل الحجوزات (محتاج مفتاح الإدارة) |
| `PATCH /api/reservations/:id` | يغيّر حالة الحجز: `confirmed` أو `cancelled` |
| `DELETE /api/reservations/:id` | يحذف حجز |
| `GET /api/reservations.csv` | تنزيل الحجوزات ملف Excel (محتاج مفتاح) |
| `GET /api/health` | فحص إن السيرفر شغال |

## الرفع على سيرفر

### cPanel (أسهل حاجة)
1. ارفعي فولدر المشروع كامل (من File Manager أو FTP) — برّه `public_html` أو جوّاه، مش فارقة.
2. من cPanel افتحي **Setup Node.js App** ← **Create Application**.
3. Application root: اسم الفولدر اللي رفعتيه.
   Application startup file: `server.js`
   Node.js version: 18 أو أحدث.
4. دوسي **Create** وبعدين **Restart**.
5. cPanel بيديكي لينك للتطبيق، وبعدها تقدري تربطيه بالدومين.

### VPS (Ubuntu)
```bash
sudo apt install nodejs npm
cd /var/www/sofra-zaman
PORT=3000 node server.js        # للتجربة
# أو بشكل دائم:
sudo npm i -g pm2 && pm2 start server.js --name sofra && pm2 save
```

## قبل ما ترفعي الموقع

- **غيّري مفتاح الإدارة.** أسهل طريقة: افتحي `server.js` وغيّري `'sofra-admin-2026'`، أو حطّي متغير بيئة `ADMIN_KEY`.
- رقم التواصل في `public/index.html` (تليفون + واتساب).
- العنوان والمواعيد في نفس الصفحة (قسم "احجز طاولتك").
- الصور دلوقتي ألوان وأشكال (CSS)، تقدري تحطي صور حقيقية بعدين في `style.css`.

## حاجات مفيدة

- **تعديل المنيو**: من `data/menu.json` بس. أي قسم جديد بيتضاف كـ tab لوحده في الموقع.
- **الحجوزات**: بتتخزن في `data/reservations.json`، وبتشوفيها من لوحة الإدارة وتنزّليها CSV.
- **حد أقصى للحماية**: السيرفر بيرفض أكتر من 12 حجز من نفس الجهاز في 10 دقايق، وبيتحقق من كل الحقول قبل الحفظ.

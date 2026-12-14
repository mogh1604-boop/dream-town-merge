# گزارش اعتبارسنجی غذامذا ۳.۳.۱

- سورس پایه: بستهٔ ۳.۳.۰
- `npm run check`: موفق
- `npm test`: **۱۶۲ موفق، صفر ناموفق، صفر Skip**
- `bash scripts/sync-android-assets.sh`: موفق
- `node --check` برای `app.js`، `game.js`، `online.js` و `cafe.js` نسخهٔ Android: موفق
- تصویر کافه: WebP با ابعاد ۱۳۴۶×۷۵۸؛ در نسخهٔ وب و Android WebView همگام شده است.
- ZIP: ۵۰۷ ورودی؛ تست CRC آرشیو موفق؛ فایل‌های ضروری سورس، تست، Android، Workflow و Supabase موجودند.
- نسخه‌ها: `BUILD_VERSION/package.json/Android versionName = 3.3.1`، `versionCode = 27`، کش `ghazamaza-full-v331`.

## محدودیت تأیید Android
در محیط آماده‌سازی این ZIP، Android SDK، Gradle و دسترسی به GitHub مخزن کاربر در دسترس نبود. بنابراین `assembleDebug` اجرا نشده و APK ساخته‌شده/Workflow سبز ادعا نمی‌شود. تأیید نهایی APK فقط پس از Push و موفقیت کامل Workflow در GitHub Actions ممکن است.

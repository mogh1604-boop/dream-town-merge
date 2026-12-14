# گزارش آزمون غذامذا ۳.۴.۰

- `npm run check`: موفق
- `npm test`: **۱۶۶ موفق، صفر ناموفق، صفر Skip**
- `bash scripts/sync-android-assets.sh`: موفق
- `node --check` برای فایل‌های JavaScript اصلی: موفق
- `node --check` برای فایل‌های تولیدشده Android (`app.js`، `game.js`، `online.js`، `cafe.js`): موفق
- بررسی نسخه: Web / Android `3.4.0`، Android `versionCode 28`، Service Worker cache `ghazamaza-full-v340`
- ZIP: سلامت CRC و ساختار پس از تولید بررسی می‌شود.

## محدودیت تأیید APK
در محیط آماده‌سازی این بسته، Gradle/Android SDK محلی اجرا نشده است. بنابراین `assembleDebug` یا APK نهایی را موفق اعلام نمی‌کنیم. Workflow مخزن کاربر باید پس از Push اجرا شود و Artifact `ghazamaza-debug-apk` را تولید کند.

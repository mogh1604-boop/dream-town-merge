# راهنمای اعمال غذامذا ۳.۳.۱ در GitHub Codespaces

## پیش از جایگزینی
در Terminal کد اسپیس:

```bash
cd /workspaces/dream-town-merge
git status --short --branch
git branch --show-current
```

اگر فایل تغییرکرده یا کار ثبت‌نشده داری، ابتدا آن را Commit یا جداگانه پشتیبان‌گیری کن. فایل ZIP را روی تغییرات ثبت‌نشده Extract نکن؛ فایل‌های هم‌نام جایگزین می‌شوند.

## اعمال ZIP
ZIP را در ریشه مخزن بارگذاری کن. سپس نام فایل را بررسی و استخراج کن:

```bash
ls -lh ghazamaza-v3.3.1-cafe-redesign.zip
unzip -t ghazamaza-v3.3.1-cafe-redesign.zip
unzip -o ghazamaza-v3.3.1-cafe-redesign.zip -d .
npm ci
npm run check
npm test
bash scripts/sync-android-assets.sh
git diff --check
```

تعداد مورد انتظار تست‌ها: **۱۶۲ موفق، صفر ناموفق**.

## بازبینی و Commit

```bash
git status --short
git diff --stat
```

فقط پس از مشاهده خروجی و اطمینان از اینکه فایل ZIP وارد Stage نمی‌شود، فایل‌های تغییرکرده را اضافه کن:

```bash
git add app.mjs styles.css sw.js package.json package-lock.json BUILD_VERSION.txt

git add android/app/build.gradle android/app/src/main/assets/www

git add tests/cafe-customization.test.mjs tests/home-redesign-smoke.test.mjs tests/ui-smoke.test.mjs tests/asset-pack.test.mjs

git add README-FA.md README_FA.md RELEASE_NOTES_3.3.1_FA.md TEST_REPORT_3.3.1_FA.md APPLY_IN_CODESPACES_3.3.1_FA.md

git diff --cached --check
git status --short
git commit -m "feat: redesign Ghazamaza cafe scene"
git push origin feat/ghazamaza-v3.2.0-install-test
```

اگر `git branch --show-current` نام دیگری نشان داد، همان نام را در دستور Push جایگزین کن. از `git add .`، `git reset --hard`، `git clean` و Force Push استفاده نکن.

## دریافت APK
پس از Push به تب **Actions** در GitHub برو و Workflow با نام **Build Ghazamaza Android APK** را باز کن. فقط وقتی همه مراحل سبز شدند، از بخش Artifacts فایل `ghazamaza-debug-apk` را دانلود و Extract کن. APK داخل آن برای تست روی گوشی است.

**محدودیت اعتبارسنجی:** در محیط آماده‌سازی این ZIP، Node.js syntax check و تست‌ها اجرا شده‌اند؛ Android SDK/Gradle و دسترسی به GitHub Actions مخزن تو در دسترس نبود. بنابراین موفقیت Gradle و تولید APK را تا اجرای سبز Workflow نمی‌توان تأیید کرد.

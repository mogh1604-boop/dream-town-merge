# اعمال غذامذا ۳.۳.۰ در GitHub Codespaces

این بسته سورس کامل و فایل‌های Android WebView را دارد اما پوشهٔ `.git` را ندارد. آن را روی مخزن موجود Extract کن تا تاریخچهٔ Git باقی بماند.

## ۱. آپلود ZIP

فایل `ghazamaza-v3.3.0-mymenu-source.zip` را با File Explorer در ریشهٔ مخزن Codespaces بارگذاری کن. قبل از Extract، در Terminal بررسی کن:

```bash
cd /workspaces/dream-town-merge
git status --short --branch
git branch --show-current
```

اگر فایل تغییریافتهٔ ثبت‌نشده داری، قبل از Extract آن را Commit یا جداگانه پشتیبان‌گیری کن؛ ZIP فایل‌های هم‌نام را جایگزین می‌کند.

## ۲. جایگزینی فایل‌ها با حفظ `.git`

```bash
unzip -o ghazamaza-v3.3.0-mymenu-source.zip -d .
npm ci
npm run check
npm test
bash scripts/sync-android-assets.sh
git diff --check
git status --short
```

انتظار آزمون‌ها: ۱۶۱/۱۶۱. اگر آزمونی ناموفق بود، Commit نکن و متن خطا را بررسی کن.

## ۳. بازبینی تغییرات و Commit

```bash
git diff --stat
git status --short
```

فقط فایل‌های همین نسخه را Stage کن؛ از `git add .` یا `git add -A` بدون بازبینی استفاده نکن:

```bash
git add app.mjs cafe.mjs game.mjs index.html styles.css sw.js package.json package-lock.json BUILD_VERSION.txt .gitignore README-FA.md README_FA.md

git add android/app/build.gradle android/app/src/main/assets/www

git add scripts/sync-android-assets.sh .github/workflows/android-apk.yml

git add tests/cafe-customization.test.mjs tests/game.test.mjs tests/home-redesign-smoke.test.mjs tests/ui-smoke.test.mjs tests/asset-pack.test.mjs

git add assets/cafe RELEASE_NOTES_3.3.0_FA.md DESIGN_RATIONALE_3.3.0_FA.md TEST_REPORT_3.3.0_FA.md APPLY_IN_CODESPACES_3.3.0_FA.md

git diff --cached --check
git status --short
git commit -m "feat: add customizable Ghazamaza cafe"
git push origin feat/ghazamaza-v3.2.0-install-test
```

اگر branch فعلی متفاوت است، قبل از Push نام branch واقعی خروجی `git branch --show-current` را به‌جای نام بالا استفاده کن.

## ۴. اجرای Workflow و دریافت APK

Push به branch معمولاً Workflow را اجرا می‌کند. وضعیت آخرین اجرا را ببین:

```bash
gh run list -w "Build Ghazamaza Android APK" -L 5
```

بعد از سبز شدن اجرا، شناسهٔ run را از خروجی بردار و Artifact را دانلود کن:

```bash
gh run download RUN_ID -n ghazamaza-debug-apk
```

فایل ZIP خروجی را Extract کن و `app-debug.apk` را روی گوشی نصب کن. این فایل Debug و برای تست است، نه بستهٔ Release نهایی فروشگاهی.

## ۵. معیار تأیید

فقط وقتی بگو APK نسخهٔ ۳.۳.۰ آماده است که Workflow کامل موفق باشد و Artifact `ghazamaza-debug-apk` واقعاً دانلود شود. در این نسخه پرداخت ریالی و بازدید عمومی آنلاین هنوز فعال نیستند.

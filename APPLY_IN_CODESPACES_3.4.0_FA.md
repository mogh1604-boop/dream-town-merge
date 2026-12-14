# راهنمای اعمال غذامذا ۳.۴.۰ در GitHub Codespaces

## ۱) پیش از جایگزینی
در ترمینال Codespaces اجرا کن:

```bash
cd /workspaces/dream-town-merge
git status --short --branch
```

اگر تغییر محلیِ تأییدنشده داری، قبل از جایگزینی از آن نسخه پشتیبان بگیر و آن را بررسی کن. این بسته بر پایه سورس ۳.۳.۱ آماده شده است.

## ۲) قراردادن ZIP
فایل `ghazamaza-v3.4.0-cafe-management.zip` را با پنل Explorer در Codespaces بارگذاری کن؛ آن را داخل پوشه پروژه قرار نده، بلکه در مسیر `/tmp` قرار بده. سپس نام واقعی فایل را در دستور زیر جایگزین کن:

```bash
mkdir -p /tmp/ghazamaza-340
unzip -q /tmp/ghazamaza-v3.4.0-cafe-management.zip -d /tmp/ghazamaza-340
cp -a /tmp/ghazamaza-340/. /workspaces/dream-town-merge/
```

این کار فایل‌های هم‌نام را جایگزین می‌کند اما فایل‌های اضافه پروژه را حذف نمی‌کند و پوشه `.git` را از ZIP دریافت نمی‌کند.

## ۳) بررسی و همگام‌سازی

```bash
cd /workspaces/dream-town-merge
npm ci
npm run check
npm test
bash scripts/sync-android-assets.sh
git diff --check
```

انتظار نسخه بسته: ۱۶۶ تست موفق، بدون Skip و Fail. اگر هر دستور خطا داد، ادامه نده و خروجی خطا را بررسی کن.

## ۴) بازبینی و Push

```bash
git status --short
git diff --stat
git add -u
git add RELEASE_NOTES_3.4.0_FA.md DESIGN_RATIONALE_3.4.0_FA.md TEST_REPORT_3.4.0_FA.md APPLY_IN_CODESPACES_3.4.0_FA.md
git diff --cached --check
git diff --cached --stat
```

فهرست فایل‌های Stage شده را بررسی کن؛ ZIP و فایل موقت نباید در Git باشند. سپس:

```bash
git commit -m "feat: redesign Ghazamaza cafe management 3.4.0"
git push origin feat/ghazamaza-v3.2.0-install-test
```

اگر شاخه فعلی نام دیگری دارد، به‌جای نام نمونه از همان شاخه‌ای استفاده کن که `git branch --show-current` نشان می‌دهد.

## ۵) دریافت APK
در GitHub مخزن پروژه وارد تب **Actions** شو و اجرای `Build Ghazamaza Android APK` را باز کن. فقط وقتی همه مراحل سبز شدند، از بخش **Artifacts** فایل `ghazamaza-debug-apk` را دریافت کن. این بسته در محیط آماده‌سازی این ZIP با Gradle ساخته نشده؛ موفقیت واقعی APK فقط با Artifact موفق GitHub Actions تأیید می‌شود.

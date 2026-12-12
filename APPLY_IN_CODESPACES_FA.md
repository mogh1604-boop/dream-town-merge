# اعمال نسخه ۲.۳.۱ در GitHub Codespaces

این بسته سورس را روی شاخه فعلی پروژه اعمال می‌کند و پوشه `.git` را در خود ندارد؛ بنابراین تاریخچه و شاخه Git موجود در Codespaces حفظ می‌شوند.

۱. فایل `Ghazamaza-2.3.1-source.zip` را در Codespaces بارگذاری کن.
۲. در Terminal از ریشه مخزن اجرا کن:

```bash
mkdir -p /tmp/ghazamaza-2.3.1 && \
unzip -q -o Ghazamaza-2.3.1-source.zip -d /tmp/ghazamaza-2.3.1 && \
cp -a /tmp/ghazamaza-2.3.1/Ghazamaza-2.3.1/. . && \
rm -rf /tmp/ghazamaza-2.3.1 && \
npm run check && npm test && git diff --check
```

۳. برای اطمینان از همگام‌بودن WebView، در صورت انجام تغییرات بیشتر اجرا کن:

```bash
bash scripts/sync-android-assets.sh
npm run check && npm test && git diff --check
```

۴. وضعیت را بررسی کن و سپس commit بگیر:

```bash
git status --short --branch
git add .
git commit -m "Release Ghazamaza 2.3.1 mobile UI and gameplay improvements"
git push
```

۵. در GitHub وارد بخش Actions شو، Workflow ساخت Android APK را اجرا کن و Artifact با نام `ghazamaza-debug-apk` را دریافت کن. ساخت محلی APK در محیطی که Android SDK ندارد انجام‌پذیر نیست.

**مهم:** این ZIP از روی سورس ارسالی ساخته شده و اطلاعات `.git` در آن موجود نبود؛ قبل از commit حتماً نام Branch و خروجی `git status` را در مخزن خودت بررسی کن. مهاجرت Supabase و راه‌اندازی VPS نیز جدا از اعمال سورس است؛ تا زمانی که مهاجرت‌ها اجرا و Edge Function منتشر نشده‌اند، جدول آنلاین و تایمر سرور زنده نیستند.

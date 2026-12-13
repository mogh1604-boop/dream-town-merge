# اعمال نسخه ۲.۳.۲ در GitHub Codespaces

این بسته سورس را روی شاخه فعلی پروژه اعمال می‌کند و پوشه `.git` را در خود ندارد؛ بنابراین تاریخچه و شاخه Git موجود در Codespaces حفظ می‌شوند.

۱. فایل `Ghazamaza-2.3.2-source.zip` را در Codespaces بارگذاری کن.
۲. در Terminal از ریشه مخزن، ابتدا وضعیت فعلی را ببین و شاخه انتشار جدید را بساز:

```bash
git status --short --branch
git switch -c release/v2.3.2
mkdir -p /tmp/ghazamaza-2.3.2 && \
unzip -q -o Ghazamaza-2.3.2-source.zip -d /tmp/ghazamaza-2.3.2 && \
cp -a /tmp/ghazamaza-2.3.2/Ghazamaza-2.3.2/. . && \
rm -rf /tmp/ghazamaza-2.3.2 && \
npm run check && npm test && git diff --check
```

۳. فایل‌های Android در بسته به‌روزرسانی شده‌اند؛ برای اطمینان می‌توانی دوباره همگام‌سازی کنی:

```bash
bash scripts/sync-android-assets.sh
npm run check && npm test && git diff --check
```

۴. وضعیت را بررسی کن و سپس commit بگیر:

```bash
git status --short --branch
git add .
git commit -m "Release Ghazamaza 2.3.2 mobile UI and gameplay improvements"
git push
```

۵. در GitHub وارد بخش Actions شو، Workflow ساخت Android APK را اجرا کن و Artifact با نام `ghazamaza-debug-apk` را دریافت کن. ساخت محلی APK در محیطی که Android SDK ندارد انجام‌پذیر نیست.

**مهم:** این ZIP از روی سورس ارسالی ساخته شده و اطلاعات `.git` در آن موجود نبود؛ قبل از commit حتماً نام Branch و خروجی `git status` را در مخزن خودت بررسی کن. مهاجرت Supabase و راه‌اندازی VPS نیز جدا از اعمال سورس است؛ تا زمانی که مهاجرت‌ها اجرا و Edge Function منتشر نشده‌اند، جدول آنلاین و تایمر سرور زنده نیستند.

**توجه:** فایل ZIP به‌صورت خودکار در Git commit نمی‌شود؛ الگوی آن به `.gitignore` اضافه شده است.

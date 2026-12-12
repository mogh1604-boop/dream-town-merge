# اعمال نسخهٔ ۳.۰.۰ غذامذا در GitHub Codespaces

این بسته کامل سورس بازی است و پوشهٔ `.git` را ندارد؛ بنابراین با کپی‌کردن فایل‌ها روی ریشهٔ مخزن، تاریخچه و تنظیمات Git موجود حفظ می‌شوند.

## ۱) بارگذاری ZIP

فایل `Ghazamaza-3.0.0.zip` را در ریشهٔ مخزن Codespaces یعنی پوشهٔ `/workspaces/dream-town-merge` بارگذاری کن. سپس Terminal را از همان ریشه باز کن.

## ۲) بازکردن ZIP روی پروژه

این دستورها را یک‌جا کپی کن:

```bash
git status --short --branch
git switch -c release/v3.0.0 2>/dev/null || git switch release/v3.0.0
mkdir -p /tmp/ghazamaza-v3
unzip -q -o Ghazamaza-3.0.0.zip -d /tmp/ghazamaza-v3
cp -a /tmp/ghazamaza-v3/Ghazamaza-3.0.0/. .
rm -rf /tmp/ghazamaza-v3
bash scripts/sync-android-assets.sh
npm run check && npm test
git diff --check
```

اگر دستور `git switch` گفت شاخه وجود دارد، همان شاخه را انتخاب می‌کند. پوشهٔ `.git` داخل ZIP نیست و با این دستورها دست‌نخورده می‌ماند.

## ۳) ثبت و ارسال نسخه به GitHub

اگر آزمون‌ها موفق بودند، این دستورها را اجرا کن:

```bash
git status --short --branch
git add -A
git commit -m "Release Ghazamaza 3.0.0"
git push -u origin release/v3.0.0
```

## ۴) دریافت APK روی گوشی

بعد از Push، در GitHub وارد مخزن پروژه و سپس بخش **Actions** شو. اجرای Workflow با نام **Build Ghazamaza Android APK** را باز کن. اگر وضعیت سبز و موفق بود، از بخش Artifacts فایل `ghazamaza-debug-apk` را دریافت و ZIP آن را استخراج کن. فایل `app-debug.apk` را به گوشی اندرویدی منتقل و نصب کن.

این APK نسخهٔ آزمایشی Debug است، نه نسخهٔ انتشار فروشگاهی. اگر Workflow قرمز شد، APK جدید ساخته نشده است؛ متن خطا باید بررسی شود.

## نکته‌های مهم

- این ZIP از سورس موجود تهیه شده و اطلاعات Git و تاریخچهٔ Commit را در خود ندارد.
- `npm test` در زمان آماده‌سازی این بسته ۱۲۲ تست موفق داشته است؛ گزارش همان اجرای آماده‌سازی در `TEST_REPORT_3.0.0_FA.md` ثبت شده.
- APK در محیط آماده‌سازی محلی ساخته یا روی گوشی واقعی آزمایش نشده است؛ ساخت APK به GitHub Actions واگذار شده.
- Supabase و پرداخت واقعی در این بسته به سرویس بیرونی متصل نشده‌اند. خرید پولی تا اتصال و آزمون درگاه غیرفعال است.

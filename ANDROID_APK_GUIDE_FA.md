# راهنمای ساخت APK غذامذا ۲.۱.۰

## ساخت خودکار در GitHub
۱. فایل‌های پروژه را در ریشه مخزن قرار دهید و به شاخه انتشار Push کنید.
۲. در GitHub وارد بخش Actions و Workflow با نام **Build Ghazamaza Android APK** شوید.
۳. پس از موفق‌شدن Job، از بخش Artifacts فایل `ghazamaza-debug-apk` را دریافت کنید.
۴. این APK نسخه آزمایشی است و شناسه آن `com.dreamtown.merge.debug` است؛ کنار نسخه Release نصب می‌شود.

## ساخت محلی در محیط دارای Android SDK و Gradle 8.9

```bash
bash scripts/sync-android-assets.sh
npm run check
npm test
cd android
gradle --no-daemon assembleDebug
```

خروجی Debug در `android/app/build/outputs/apk/debug/app-debug.apk` قرار می‌گیرد.

## نسخه و تمام‌صفحه
- `versionCode` برابر ۱۷ و `versionName` برابر ۲.۱.۰ است.

## تمام‌صفحه و سازگاری Save
- Android نوار وضعیت و نوار ناوبری را در حالت immersive پنهان می‌کند؛ با کشیدن از لبه صفحه می‌توان آن‌ها را موقتاً دید.
- `applicationId` روی `com.dreamtown.merge` باقی مانده تا نسخه Release با همان کلید قبلی قابلیت به‌روزرسانی داشته باشد.
- APK Debug دارای پسوند `.debug` است و داده‌های جداگانه‌ای دارد؛ برای آزمون مهاجرت Save از APK Release امضاشده با کلید قبلی استفاده کنید.
- شناسه‌های داخلی زنجیره‌ها و کلیدهای ذخیره‌سازی حفظ شده‌اند و Save قدیمی بدون پاک‌کردن پیشرفت به محصولات غذامذا نگاشت می‌شود.

## پیش از انتشار
نام حقوقی ناشر، ایمیل پشتیبانی و مدارک حقوقی باید تکمیل شوند. برای Release لازم است فایل APK با کلید امضای معتبر قبلی ساخته شود. پرداخت واقعی هنوز فعال نیست.

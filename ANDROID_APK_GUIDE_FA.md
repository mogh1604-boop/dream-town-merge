# راهنمای ساخت APK غذامذا ۲.۳.۰

روش پیشنهادی ساخت APK از طریق GitHub Actions است تا نیازی به نصب Android SDK و Gradle روی ویندوز نباشد.

۱. طبق `APPLY_IN_CODESPACES_FA.md` فایل سورس را جایگزین و Push کن.
۲. وارد [GitHub Actions پروژه](https://github.com/mogh1604-boop/dream-town-merge/actions) شو.
۳. آخرین اجرای `Build Ghazamaza Android APK` را باز کن.
۴. بعد از وضعیت Success، در بخش Artifacts فایل `ghazamaza-debug-apk` را دانلود کن.
۵. ZIP را استخراج کن و `app-debug.apk` را روی گوشی نصب کن.

Workflow با Java 17، Gradle 8.9 و Android SDK 35 اجرا می‌شود. APK آزمایشی Debug است و شناسه بسته آن `com.dreamtown.merge.debug` است. تست روی دستگاه واقعی همچنان لازم است.

برای فعال‌شدن شناسه‌های آنلاین و جدول برترین‌ها، علاوه بر APK باید راهنمای `ONLINE_BACKEND_SETUP_FA.md` را تکمیل و پروژه Supabase را Deploy کنی.

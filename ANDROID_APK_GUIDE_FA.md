# راهنمای ساخت APK آزمایشی شهرک رویایی ۰.۶.۰

این بسته APK باینری ندارد؛ GitHub Actions آن را با Android SDK و Gradle می‌سازد.

۱. ZIP پروژه را روی گوشی استخراج کنید.
۲. در GitHub یک repository خالی بسازید. گزینه افزودن README یا فایل‌های اولیه را انتخاب نکنید.
۳. داخل repository، از Upload files استفاده کنید و تمام **محتویات** پوشه استخراج‌شده را بارگذاری کنید؛ نه اینکه یک پوشه تو در تو در ریشه قرار دهید. مسیر `.github/workflows/android-apk.yml` باید در repository موجود باشد.
۴. Commit changes را بزنید.
۵. به تب Actions بروید، workflow `Build Android APK` را انتخاب و `Run workflow` را اجرا کنید.
۶. پس از سبز شدن job، Artifact با نام `dream-town-merge-debug-apk` را در پایین صفحه دانلود کنید.
۷. فایل ZIP آرتیفکت را استخراج و `app-debug.apk` را نصب کنید.

اگر build قرمز شد، وارد run شوید و متن مرحله قرمز را ارسال کنید. اگر build سبز شد، فایل APK را نصب و گزارش تست را طبق `TEST_REPORT_FA.md` اجرا کنید.

نکته: خروجی Debug مخصوص تست است، امضای انتشار بازار نیست. خرید فروشگاه در این نسخه sandbox محلی است و از هیچ حسابی وجه کسر نمی‌شود.

# راهنمای انتقال غذامذا ۲.۲.۰ در ویندوز و GitHub Codespaces

۱. ZIP نسخه ۲.۲.۰ را در ویندوز دانلود کن.
۲. Codespace قبلی پروژه `dream-town-merge` را باز کن؛ شاخه کاری قبلی `release/v1.3.1` را نگه دار.
۳. فایل `Ghazamaza-2.2.0-optimized-source.zip` را با Explorer از ویندوز به ریشه پوشه پروژه در Codespaces بکش و رها کن.
۴. در ترمینال Codespaces این دستور را اجرا کن تا فایل‌ها استخراج و جایگزین شوند و ZIP آپلودشده پس از استخراج حذف شود:

```bash
cd /workspaces/dream-town-merge && \
mkdir -p /tmp/ghazamaza-2.2.0 && \
unzip -q -o Ghazamaza-2.2.0-optimized-source.zip -d /tmp/ghazamaza-2.2.0 && \
cp -a /tmp/ghazamaza-2.2.0/Ghazamaza-2.2.0/. . && \
rm -rf /tmp/ghazamaza-2.2.0 && \
rm -f Ghazamaza-2.2.0-optimized-source.zip && \
bash scripts/sync-android-assets.sh && \
npm run check && npm test && git diff --check
```

۵. اگر انتهای تست‌ها `# pass 90` و `# fail 0` بود، تغییرات را ثبت و ارسال کن:

```bash
cd /workspaces/dream-town-merge && \
git add -A && \
git diff --cached --check && \
git commit -m "Release Ghazamaza 2.2.0 tutorial and artwork polish" && \
git push origin release/v1.3.1
```

۶. بعد از Push این صفحه را باز کن: https://github.com/mogh1604-boop/dream-town-merge/actions
۷. اجرای `Build Ghazamaza Android APK` را باز کن و پس از موفقیت از بخش Artifacts فایل `ghazamaza-debug-apk` را دریافت کن.
۸. فایل ZIP دانلودی را استخراج و `app-debug.apk` را نصب کن.

## نکات مهم
- ZIP سورس را بعد از استخراج از ریشه پروژه پاک کن؛ دستور بالا این کار را انجام می‌دهد تا سورس ZIP حجیم اشتباهاً commit نشود.
- خریدهای واقعی فروشگاه در این نسخه همچنان به درگاه پرداخت متصل نیستند.
- APK workflow از نوع Debug است و applicationId آن `com.dreamtown.merge.debug` است؛ این APK با نسخه Release شناسه نصب جداگانه دارد و ذخیره‌های آن مستقل هستند.
- قبل از Push، مطمئن شو در همان Codespace و شاخه `release/v1.3.1` هستی.

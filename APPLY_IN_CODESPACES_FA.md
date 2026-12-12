# راهنمای انتقال غذامذا ۲.۳.۰ در ویندوز و GitHub Codespaces

۱. فایل `Ghazamaza-2.3.0-optimized-source.zip` را در ویندوز دانلود کن.
۲. Codespace قبلی پروژه `dream-town-merge` را باز کن؛ شاخه `release/v1.3.1` را نگه دار.
۳. فایل ZIP را با Explorer ویندوز به ریشه پوشه پروژه در Codespaces بکش و رها کن.
۴. در ترمینال Codespaces اجرا کن:

```bash
cd /workspaces/dream-town-merge && \
mkdir -p /tmp/ghazamaza-2.3.0 && \
unzip -q -o Ghazamaza-2.3.0-optimized-source.zip -d /tmp/ghazamaza-2.3.0 && \
cp -a /tmp/ghazamaza-2.3.0/Ghazamaza-2.3.0/. . && \
rm -rf /tmp/ghazamaza-2.3.0 && \
find . -maxdepth 1 -type f -name 'Ghazamaza-*.zip' -delete && \
bash scripts/sync-android-assets.sh && \
npm run check && npm test && git diff --check
```

۵. اگر انتهای تست‌ها `# pass 101` و `# fail 0` بود، تغییرات را ارسال کن:

```bash
cd /workspaces/dream-town-merge && \
git add -A && \
git diff --cached --check && \
git commit -m "Release Ghazamaza 2.3.0 online identity and leaderboard" && \
git push origin release/v1.3.1
```

۶. در صفحه [GitHub Actions](https://github.com/mogh1604-boop/dream-town-merge/actions)، اجرای `Build Ghazamaza Android APK` را باز کن و پس از موفقیت Artifact با نام `ghazamaza-debug-apk` را دریافت کن.
۷. ZIP خروجی را استخراج و `app-debug.apk` را نصب کن.

## نکات مهم

- ZIP سورس پس از استخراج حذف می‌شود تا تصادفاً Commit نشود.
- پیش از اتصال Supabase، جدول برترین‌ها در حالت راه‌اندازی نمایش داده می‌شود و شناسه‌ها تأیید آنلاین نیستند. راهنمای `ONLINE_BACKEND_SETUP_FA.md` را جداگانه دنبال کن.
- کلید محرمانه Supabase نباید داخل سورس، GitHub یا APK قرار بگیرد.
- APK خروجی Debug با شناسه `com.dreamtown.merge.debug` جداگانه نصب می‌شود و ذخیره‌اش با نسخه Release مشترک نیست.
- برای به‌روزرسانی مستقیم نسخه Release روی گوشی، APK باید با کلید امضای قبلی ساخته شود.

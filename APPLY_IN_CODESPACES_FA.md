# راهنمای انتقال نسخه ۲.۱.۰ به Codespaces

۱. فایل `Ghazamaza-2.1.0-optimized-source.zip` را در ریشه مخزن Codespaces بارگذاری کن.

۲. این دستور سورس را روی پروژه فعلی جایگزین می‌کند، فایل‌های Android را همگام می‌کند و تست‌ها را اجرا می‌کند. پوشه `.git` مخزن حذف یا جایگزین نمی‌شود.

```bash
cd /workspaces/dream-town-merge && \
mkdir -p /tmp/ghazamaza-2.1.0 && \
unzip -q -o Ghazamaza-2.1.0-optimized-source.zip -d /tmp/ghazamaza-2.1.0 && \
cp -a /tmp/ghazamaza-2.1.0/Ghazamaza-2.1.0/. . && \
rm -rf /tmp/ghazamaza-2.1.0 && \
bash scripts/sync-android-assets.sh && \
npm run check && npm test
```

۳. اگر همه تست‌ها موفق بودند، تغییرات را Commit و Push کن. فایل ZIP پچ قبلی را با `git add -A` وارد مخزن نکن.

```bash
git add -u && \
git add assets/shop/2026 RELEASE_NOTES_2.1.0_FA.md TEST_REPORT_2.1.0_FA.md APPLY_IN_CODESPACES_FA.md && \
git diff --cached --check && \
git commit -m "Release Ghazamaza 2.1.0 mobile and economy revamp" && \
git push origin release/v1.3.1
```

۴. در GitHub بخش Actions، اجرای `Build Ghazamaza Android APK` را باز کن. پس از موفقیت، Artifact به نام `ghazamaza-debug-apk` را دریافت کن.

APK Debug با شناسه `com.dreamtown.merge.debug` نصب می‌شود و ذخیره جداگانه دارد. برای انتشار روی نسخه Release قبلی باید با کلید امضای قبلی ساخته شود.

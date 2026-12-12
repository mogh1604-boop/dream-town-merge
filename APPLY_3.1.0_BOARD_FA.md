# راهنمای اعمال نسخهٔ ۳.۱.۰ غذامذا در Codespaces

۱. فایل `Ghazamaza-3.1.0-board-update.zip` را در ریشهٔ مخزن، کنار `package.json` بارگذاری کن. فایل ZIP شامل پوشهٔ `.git` نیست و نباید پوشهٔ `.git` موجود را حذف کنی.

۲. اگر روی شاخهٔ `release/v3.0.0` هستی و هنوز شاخهٔ ۳.۱.۰ را نساخته‌ای، در ترمینال اجرا کن:

```bash
git status --short --branch
git switch -c release/v3.1.0
```

اگر شاخه از قبل وجود دارد، از این دستور استفاده کن:

```bash
git switch release/v3.1.0
```

۳. فایل‌ها را در ریشهٔ پروژه استخراج کن:

```bash
ls -lh Ghazamaza-3.1.0-board-update.zip
unzip -o Ghazamaza-3.1.0-board-update.zip -d .
```

۴. فایل‌های Android را با منبع وب هماهنگ کن و آزمون‌ها را اجرا کن:

```bash
bash scripts/sync-android-assets.sh
npm run check
npm test
git diff --check
```

۵. فقط اگر همهٔ آزمون‌ها موفق بودند، تغییرها را ثبت و Push کن:

```bash
git add -A
git commit -m "Release Ghazamaza 3.1.0 board experience"
git push -u origin release/v3.1.0
```

۶. در GitHub وارد Actions شو. پس از موفقیت Workflow ساخت Android، Artifact با نام `ghazamaza-debug-apk` را دانلود کن، ZIP آن را استخراج کن و APK را روی گوشی نصب کن.

**مهم:** این نسخه Migrationهای امنیتی قبلی را همراه دارد؛ آن‌ها را در این مرحله روی Supabase اجرا نکن. اجرای دیتابیس به مرحلهٔ اتصال سرور و بررسی تنظیمات پروژهٔ واقعی موکول می‌شود.

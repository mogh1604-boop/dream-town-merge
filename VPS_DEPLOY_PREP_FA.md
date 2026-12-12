# آماده‌سازی VPS غذامذا

این مرحله فقط کلاینت وب بازی را روی VPS میزبانی می‌کند. نسخه فعلی سیستم بازیکنان و جدول رتبه‌بندی از Supabase Auth + Database + Edge Function استفاده می‌کند؛ بنابراین نصب Nginx به‌تنهایی جدول آنلاین را فعال نمی‌کند.

## پیش‌نیاز
- Ubuntu 22.04/24.04 یا Debian 12
- دامنه‌ای که رکورد A (و در صورت استفاده AAAA) آن به IP سرور اشاره کند
- دسترسی SSH با کلید و کاربر sudo/root
- باز بودن پورت‌های 80 و 443؛ SSH فقط برای IPهای مورداعتماد محدود شود

## استقرار کلاینت
از ریشه پروژه روی سرور اجرا شود:

```bash
DOMAIN=game.example.com SOURCE_DIR=/path/to/Ghazamaza-3.0.0 bash deploy/vps/install-static.sh
```

سپس گواهی TLS:

```bash
apt-get install -y certbot python3-certbot-nginx
certbot --nginx -d game.example.com
```

## آنلاین‌سازی
1. در Supabase پروژه بساز و migrationهای `supabase/migrations` را به ترتیب اجرا کن.
2. Edge Function `supabase/functions/ghazamaza-api` را deploy کن.
3. در تنظیمات Function، `SUPABASE_URL`، کلید عمومی/anon و `SUPABASE_SECRET_KEY` یا `SUPABASE_SERVICE_ROLE_KEY` را فقط به‌صورت secret تنظیم کن.
4. آدرس پروژه و کلید عمومی را در `window.GHAZAMAZA_ONLINE_CONFIG` داخل `index.html` وارد کن. کلید secret/service role را هرگز در فایل‌های کلاینت قرار نده.
5. در Supabase Anonymous Sign-ins را فعال کن. اگر CAPTCHA را فعال می‌کنی، token provider نیز باید در کلاینت متصل شود.
6. عملکرد signup، ثبت شناسه یکتا، sync، leaderboard، refresh session و حذف حساب را با دو حساب آزمایشی بررسی کن.

## وضعیت جوایز
جوایز جدول فعلاً نمایش داده می‌شوند و هنوز واریز خودکار ندارند. قبل از فعال‌کردن جایزه واقعی باید نهایی‌سازی هر دوره، خزانه جایزه، claim idempotent، پایش خطا و محدودیت ضدتقلب سمت سرور اضافه و آزمایش شود.

# دیجی‌فیر روی Vercel — راهنمای آپلود (۵ دقیقه)

این پوشه **کرکتِ آمادهٔ Vercel** است: سایت استاتیک + سرویس AI همان فایل `api/index.py`
(Serverless Function). به Hugging Face احتیاج ندارد؛ اما اگر خواستید می‌توانید هر دو راه را نگه دارید.

## ۱) آپلود

**روش ساده (وب):**
1. به [vercel.com/new](https://vercel.com/new) بروید
2. پوشه `digifair-vercel` را بکشید و رها کنید (انتخاب **Deploy**)
3. تمام — آدرس مثل `https://digifair-xyz.vercel.app` می‌گیرید

**روش Git (GitHub → Vercel):**
1. پوشه را در GitHub push کنید
2. در Vercel → Import Repository → Root: ریشه‌ی ریپو (بدون نتظیم اضافی)
3. Deploy

## ۲) سکرت‌ها (Environment Variables)

در Project Settings → Environment Variables این ۳ مورد را بسازید:

| نام | مقدار |
|---|---|
| `AI_API_URL` | `https://openrouter.ai/api/v1/chat/completions` |
| `AI_API_KEY` | کلید OpenRouter شما |
| `AI_MODEL` | `openai/gpt-oss-20b:free` |

> بعد از اضافه‌کردن، یک Redeploy بزنید (Deployments → ⋮ → Redeploy).

بدون سکرت هم کار می‌کند (RAG قواعد محلی)، با سکرت جواب‌های LLM می‌شود.

## ۳) تست بعد از دیپلوی

```
curl https://YOUR-APP.vercel.app/api/health
# → {"ok":true,"ai_engine":"external-api","model":"openai/gpt-oss-20b:free"}
```

## چرا PDFها در `/kb/pdfs/`؟
Vercel فایل‌های همان پوشه را به‌عنوان استاتیک سرو می‌کند — `/kb/pdfs/*.pdf` بدون هیچ تابعی دانلود می‌شوند.
JSONهای دانش RAG در `api/kb/` برای دسترسی فانکشن کپی شده‌اند.

## محدودیت Hobby Vercel
- تابع: ۶۰ ثانیه، ۳ گیگ رم — برای RAG بیشازکافی است
- نسخه Hobby رایگان: رم غیرفعال اگر ۲۰ دقیقه کسی درخواست ندهد (Cold Start ~۱۰ثانیه)

---

## پایه دانش و PDFها
- **۶ کتاب آموزشی + نقشه محل** به‌صورت متن در `api/kb/*.json` (۷۲ قطعه برای RAG)
- **۶ PDF کتاب** در `/kb/pdfs/` — رایگان و استاتیک سرو می‌شوند (لینک دانلود در صفحه آموزش)
- **`docs/RAG-SPEC.pdf`** — مستند فنی موتور RAG (نقشه و آموزش، ۴ فصل: چیست، پایه دانش، به‌روزسانی، اندپوینت‌ها)

## دو نسخه دیگر هم هست

- **`digifair-like/`** — سایت استاتیک (برای GitHub Pages / Netlify / هر هاستی)
- **`digifair-ai/`** — سرویس FastAPI کامل‌تر با PDFساز و Space-ready (برای Hugging Face)

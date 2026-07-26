"""
دیجی‌فیر AI — سرویس هوش مصنوعی فروشگاه رویدادها
=================================================
سه موتور روی Vercel Serverless — فارسی و راست‌چین (هم‌خانواده با نسخه Hugging Face):

  /health   → وضعیت سرویس و کلید API خارجی
  /chat     → چت‌بات فروش فارسی (RAG روی محصولات + پایش کلیدواژه + LLM API اختیاری)
  /search   → جستجوی معنایی/کلیدواژه‌ای فارسی
  /recommend→ پیشنهادگر محصول مرتبط (bundle دوستان)

متغیرهای محیطی (در Settings → Secrets/Variables اسپیس):
  AI_API_URL    مثل  https://api.openai.com/v1/chat/completions  (یا Groq/OpenRouter)
  AI_API_KEY    کلید API
  AI_MODEL      مثل  gpt-4o-mini  (پیش‌فرض: gpt-4o-mini)
  HF_TOKEN      اختیاری
"""
from __future__ import annotations

import json
import os
import re
import time
import unicodedata
import urllib.request
import urllib.error
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

APP_DIR = Path(__file__).resolve().parent
TTL_CACHE = 300.0

# ---------------- env ----------------
AI_API_URL = os.getenv("AI_API_URL", "").strip()
AI_API_KEY = os.getenv("AI_API_KEY", "").strip()
AI_MODEL = os.getenv("AI_MODEL", "gpt-4o-mini").strip()

# ---------------- load static data ----------------
with open(APP_DIR / "data" / "products-fa.json", encoding="utf-8") as f:
    PRODUCTS: dict = json.load(f)

PRODUCT_ITEMS = [{"id": k, "text": v} for k, v in PRODUCTS.items()]

SYSTEM_PROMPT_FA = (
    "تو «دستیار فروش دیجی‌فیر» هستی؛ پلتفرم تأمین خدمات و کالای رویدادها و نمایشگاه‌ها "
    "(غرفه‌سازی، تجهیزات صوتی/تصویری، چاپ، تدارکات، نیروی انسانی، حمل‌ونقل، رسانه). "
    "همیشه فارسیِ روان، مؤدب و کوتاه (حداکثر ۵ خط) جواب بده. "
    "قیمت‌ها تومان‌اند؛ اگر موضوع نامرتبط پرسیده شد، مؤدبانه به خدمات دیجی‌فیر برگرد. "
    "در پایان، اگر محصول مناسبی هست، شناسه‌اش را به‌صورت [PROD:id] بنویس تا لینک ساخته شود. "
    "اگر سفارش جدی بود، کاربر را به ثبت سفارش در سایت یا واتس‌اپ 09122030126 راهنما کن."
)

# ---------------- semantic engine (optional MiniLM) ----------------
_sem_model = None


def _try_load_semantic():
    global _sem_model
    if _sem_model is not None:
        return _sem_model
    try:
        from sentence_transformers import SentenceTransformer  # heavy; only on demand

        _sem_model = SentenceTransformer("sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2")
    except Exception:
        _sem_model = False
    return _sem_model


def _norm_fa(s: str) -> str:
    """Normalize Persian/Arabic chars, teardown tatweel, lowercase."""
    s = unicodedata.normalize("NFKC", s or "")
    s = s.replace("\u0640", "")  # tatweel
    s = s.replace("ي", "ی").replace("ك", "ک")
    s = re.sub(r"[^a-z0-9A-Zآ-ی\s]", " ", s)
    return s.strip().lower()


def _fa_num(n: int) -> str:
    return f"{n:,}".replace(",", "٬")


# ---------------- app ----------------
app = FastAPI(title="Digifair AI", version="1.0.0", docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_cache = {"ts": 0.0}


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$")
    content: str = Field(..., max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: list[ChatMessage] = Field(default_factory=list, max_items=12)


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=200)


class RecommendRequest(BaseModel):
    product_id: str = Field(..., min_length=1, max_length=80)


# ---------------- helpers ----------------
def _intent_products(message: str, limit: int = 4) -> list[dict]:
    """Keyword/RAG-lite: match user words against product texts."""
    t = _norm_fa(message)
    words = set(t.split())
    scored = []
    for it in PRODUCT_ITEMS:
        pt = _norm_fa(it["text"])
        pwords = set(pt.split())
        score = len(words & pwords)
        # loose contains boost
        for w in words:
            if len(w) >= 3 and w in pt:
                score += 1
        if score:
            scored.append((score, it))
    scored.sort(key=lambda x: -x[0])
    return [s[1] for s in scored[:limit]]


def _build_context(matches: list[dict]) -> str:
    if not matches:
        return "محصول مرتبطی یافت نشد؛ کاربر را به دسته‌بندی‌ها راهنما کن."
    lines = "\n".join(f"- [{m['id']}] {m['text']}" for m in matches)
    return "محصولات مرتبط کاتالوگ دیجی‌فیر:\n" + lines


def _fallback_faq(message: str) -> Optional[str]:
    t = _norm_fa(message)
    rules = [
        (["سلام", "درود", "hi", "hello"], "سلام! به دیجی‌فیر خوش آمدید. ",
        ),
    ]
    if any(w in t for w in ["سلام", "درود", "سلام علیکم"]):
        return "سلام و درود! من دستیار خرید دیجی‌فیر هستم. برای غرفه، تجهیزات، چاپ یا پذیرایی رویدادتان چه کمکی می‌توانم بکنم؟"
    if "قیمت" in t or "هزینه" in t or "چقدر" in t or "چنده" in t:
        m = _intent_products(message, 3)
        if m:
            lst = "، ".join(x["text"].split("—")[0].strip() for x in m)
            return f"برای قیمت دقیق، این موارد مرتبط‌اند: {lst}. قیمت‌ها به متراژ/مدت بستگی دارد؛ بگویید چه متراژ و چه تاریخی تا پیش‌فاکتور بدهم."
        return "قیمت‌ها بر اساس نوع خدمت، متراژ و تاریخ رویداد متفاوت است؛ لطفاً بفرمایید برای چه خدمتی (مثلاً غرفه، ویدئووال، کترینگ)؟"
    if any(w in t for w in ["تماس", "تلفن", "واتساپ", "واتس‌اپ", "شماره"]):
        return "راه‌های تماس: تلفن ۰۲۱-۳۲۸۰۵، واتس‌اپ ۰۹۱۲۲۲۳۰۱۲۶، تلگرام و اینستاگرام @digifairco. در سایت هم دکمه‌های شناور پایین-راست هست."
    if any(w in t for w in ["سفارش", "خرید", "رزرو"]):
        return "برای ثبت سفارش، محصول را به سبد خرید سایت اضافه و فرم را بفرستید؛ سفارش مستقیم به واتس‌اپ ما می‌رسد و کارشناس تأمین هماهنگ می‌کند. پرداخت، پس از انجام کار در محل است."
    if any(w in t for w in ["پرداخت", "تسویه", "فیش"]):
        return "تسویه سفارش پس از تحویل خدمت در محل رویداد انجام می‌شود؛ بدون هزینه پنهان. جزئیات در صفحه «قوانین و مقررات» سایت است."
    if any(w in t for w in ["کجا", "آدرس", "لوکیشن", "نمایشگاه کجاست"]):
        return "ما در تهران، محل دائمی نمایشگاه‌های بین‌المللی مستقریم و خدمات را در سراسر کشور ارائه می‌دهیم."
    return None


def _call_external_llm(req: ChatRequest, context: str) -> Optional[str]:
    """Optional OpenAI-compatible chat completion; returns None on any failure."""
    if not (AI_API_URL and AI_API_KEY):
        return None
    messages = [{"role": "system", "content": SYSTEM_PROMPT_FA + "\n\n" + context}]
    for h in req.history[-6:]:
        messages.append({"role": h.role, "content": h.content})
    messages.append({"role": "user", "content": req.message})
    body = json.dumps(
        {"model": AI_MODEL, "messages": messages, "temperature": 0.4, "max_tokens": 400}
    ).encode("utf-8")
    r = urllib.request.Request(
        AI_API_URL,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {AI_API_KEY}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(r, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


def _extract_product_ids(text: str, matches: list[dict]) -> list[str]:
    ids = re.findall(r"\[PROD:([a-z0-9_\-]+)\]", text)
    ids = [i for i in ids if i in PRODUCTS]
    if not ids:
        ids = [m["id"] for m in matches[:2]]
    return ids[:3]


def _rule_based_reply(req: ChatRequest, matches: list[dict]) -> str:
    faq = _fallback_faq(req.message)
    if faq:
        return faq
    if matches:
        intro = "با توجه به درخواست شما، این خدمات دیجی‌فیر مناسب‌اند:"
        lines = [f"• {m['text']}" for m in matches[:3]]
        tail = "برای ثبت، همین محصول را در سایت به سبد خرید اضافه کنید یا در واتس‌اپ پیام بدهید؛ کارشناس تأمین قیمت نهایی و زمان‌بندی را هماهنگ می‌کند."
        prods = " ".join(f"[PROD:{m['id']}]" for m in matches[:3])
        return "\n".join([intro] + lines + [tail, prods])
    return (
        "متوجه‌ای نشدم؛ لطفاً بفرمایید دنبال چه خدمتی برای رویدادتان هستید "
        "(غرفه، تجهیزات صوتی/تصویری، چاپ، تدارکات، نیروی انسانی، حمل‌ونقل یا رسانه)؟ "
        "می‌توانید دسته‌بندی‌ها را هم در سایت ببینید."
    )


# ---------------- endpoints ----------------
@app.get("/health")
def health():
    return {
        "ok": True,
        "ai_engine": "external-api" if (AI_API_URL and AI_API_KEY) else "rule-based-fa",
        "products": len(PRODUCTS),
        "semantic": bool(_sem_model),
        "model": AI_MODEL if (AI_API_URL and AI_API_KEY) else None,
    }


@app.post("/chat")
def chat(req: ChatRequest):
    matches = _intent_products(req.message, 4)
    context = _build_context(matches)
    reply = _call_external_llm(req, context)
    engine = "api"
    if not reply:
        reply = _rule_based_reply(req, matches)
        engine = "rules"
    prods = _extract_product_ids(reply, matches)
    reply = re.sub(r"\s*\[PROD:[a-z0-9_\-]+\]", "", reply).strip()
    return {
        "reply": reply,
        "engine": engine,
        "products": [{"id": pid, "text": PRODUCTS[pid]} for pid in prods],
    }


@app.post("/search")
def search(req: SearchRequest):
    q = _norm_fa(req.query)
    if not q:
        raise HTTPException(400, "عبارت جستجو خالی است")

    used = "keyword"
    results: list[dict] = []

    # 1) try semantic
    model = _try_load_semantic()
    if model:
        try:
            import numpy as np

            embs = model.encode([req.query] + [it["text"] for it in PRODUCT_ITEMS])
            qv, pv = embs[0], embs[1:]
            denom = np.linalg.norm(pv, axis=1) * np.linalg.norm(qv)
            denom = np.where(denom == 0, 1.0, denom)
            sims = (pv @ qv) / denom
            idxs = sims.argsort()[::-1][:6]
            results = [
                {"id": PRODUCT_ITEMS[i]["id"], "text": PRODUCT_ITEMS[i]["text"],
                 "score": round(float(sims[i]), 3)}
                for i in idxs if float(sims[i]) > 0.25
            ]
            if results:
                used = "semantic"
        except Exception:
            results = []

    # 2) keyword fallback (always available)
    if not results:
        words = set(q.split())
        scored = []
        for it in PRODUCT_ITEMS:
            pt = _norm_fa(it["text"])
            score = len(words & set(pt.split()))
            for w in words:
                if len(w) >= 3 and w in pt:
                    score += 1
            if score:
                scored.append((score, it))
        scored.sort(key=lambda x: -x[0])
        results = [
            {"id": it["id"], "text": it["text"], "score": sc}
            for sc, it in scored[:6]
        ]

    return {"query": req.query, "engine": used, "results": results}


# co-purchase / bundle knowledge (curated, extensible)
_BUNDLES = {
    "booth_p12": ["booth_brand", "gw_55", "catering_am"],
    "booth_p24": ["booth_brand", "videowall", "hostess", "coffeebar"],
    "booth_brand": ["print_banner", "catalog"],
    "gw_55": ["videowall", "sound_full"],
    "videowall": ["gw_55", "sound_full", "photo_pack"],
    "sound_full": ["gw_55", "translator"],
    "print_banner": ["catalog", "booth_brand"],
    "catalog": ["print_banner", "catering_am"],
    "catering_am": ["coffeebar", "hostess"],
    "coffeebar": ["catering_am", "hostess"],
    "hostess": ["catering_am", "booth_brand", "photo_pack"],
    "translator": ["sound_full", "hostess"],
    "photo_pack": ["videowall", "hostess"],
    "logistics": ["booth_p12", "print_banner"],
}


@app.post("/recommend")
def recommend(req: RecommendRequest):
    pid = req.product_id
    if pid not in PRODUCTS:
        raise HTTPException(404, "محصول یافت نشد")
    ids = _BUNDLES.get(pid)
    if not ids:
        # semantic-ish fallback: share words with others
        base = set(_norm_fa(PRODUCTS[pid]).split())
        cand = []
        for it in PRODUCT_ITEMS:
            if it["id"] == pid:
                continue
            sc = len(base & set(_norm_fa(it["text"]).split()))
            if sc:
                cand.append((sc, it["id"]))
        cand.sort(key=lambda x: -x[0])
        ids = [c[1] for c in cand[:3]]
    return {
        "product_id": pid,
        "also_bought": [{"id": i, "text": PRODUCTS[i]} for i in ids if i in PRODUCTS],
    }


# ================================================================
#  مدرسه دیجی‌فیر — RAG آموزشی بر پایه کتاب‌های درسی
# ================================================================
KB_DIR = APP_DIR / "kb"

FA_STOPWORDS = set("""و در به از که این با برای را است است که یک های تا بر آن هم یا نیز اما اگر هر همه ما شما او ایشان را به‌از به‌رای نیست هست می می‌شود می‌کند می‌شود شده شود کنید کرد کنید چه چی چقدر کجا کی چون زیرا بنابراین البته همچنین بر روی داخل بین دارای دارند دارد داریم شده‌اید""".split())


def _load_kb():
    docs = []
    for f in sorted(KB_DIR.glob("*.json")):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            for b in data.get("books", []):
                docs.append(b)
        except Exception:
            continue
    return docs


KB_BOOKS = _load_kb()

KB_CHUNKS = []  # {id, book, chapter, text}
for _b in KB_BOOKS:
    for _ci, _c in enumerate(_b.get("chapters", [])):
        for _pi, _p in enumerate(_c.get("paragraphs", [])):
            KB_CHUNKS.append({
                "id": f"{_b['id']}#c{_ci}p{_pi}",
                "book": _b["title"],
                "chapter": _c["title"],
                "text": _p,
            })


def _tokens(s: str):
    t = _norm_fa(s)
    return [w for w in t.split() if len(w) > 2 and w not in FA_STOPWORDS]


# ---- TF-IDF index (pure python; no hard deps) ----
def _build_tfidf(chunks):
    import math
    df = {}
    for ch in chunks:
        for w in set(_tokens(ch["text"])):
            df[w] = df.get(w, 0) + 1
    n = max(len(chunks), 1)
    idf = {w: math.log((n + 1) / (c + 1)) + 1 for w, c in df.items()}
    vecs = []
    for ch in chunks:
        tf = {}
        for w in _tokens(ch["text"]):
            tf[w] = tf.get(w, 0) + 1
        # عنوان فصل/کتاب را ۳ برابر وزن بده تا رتبه‌بندی مبحث-محور شود
        for w in _tokens(ch["book"] + " " + ch["chapter"]):
            tf[w] = tf.get(w, 0) + 3
        v = {w: c * idf.get(w, 0) for w, c in tf.items()}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1.0
        ch["book_ch"] = ch["book"] + " — " + ch["chapter"]
        vecs.append(({w: x / norm for w, x in v.items()}))
    return idf, vecs


if KB_CHUNKS:
    _KB_IDF, _KB_VECS = _build_tfidf(KB_CHUNKS)
else:
    _KB_IDF, _KB_VECS = {}, []


def _kb_search(query: str, k: int = 4, min_score: float = 0.06):
    """Cosine similarity over TF-IDF; returns [(score, chunk)]."""
    import math
    tf = {}
    for w in _tokens(query):
        tf[w] = tf.get(w, 0) + 1
    qv = {w: c * _KB_IDF.get(w, 0) for w, c in tf.items()}
    norm = math.sqrt(sum(x * x for x in qv.values())) or 1.0
    qv = {w: x / norm for w, x in qv.items()}
    if not qv:
        return []
    scored = []
    for i, cv in enumerate(_KB_VECS):
        dot = sum(qv.get(w, 0.0) * cv.get(w, 0.0) for w in (set(qv) & set(cv)))
        if dot > min_score:
            scored.append((round(dot, 4), KB_CHUNKS[i]))
    scored.sort(key=lambda x: -x[0])
    return scored[:k]


def _trim(s: str, limit: int = 420) -> str:
    s = s.strip()
    return s if len(s) <= limit else s[:limit].rsplit(" ", 1)[0] + "…"


TUTOR_SYSTEM = (
    "تو «استاد آموزشی دیجی‌فیر» هستی؛ مربی صنعت نمایشگاه و رویدادها. "
    "پاسخ‌ها فقط بر اساس بخش‌های کتابی می‌شود که در اختیارت گذاشته شده است (متد RAG). "
    "فارسی روان، آموزشی و ساخت‌یافته جواب بده (حداکثر ۸ خط). "
    "اگر بخش‌های کتاب جواب را کامل پوشش نمی‌دهند، صادقانه بگو در کتاب‌های موجود چیست. "
    "در انتها، از آموزش‌گیرنده دعوت کن که سؤال بعدی را بپرسد یا در سایت خدمت رزرو کند."
)


def _tutor_llm(req: ChatRequest, hits) -> Optional[str]:
    if not (AI_API_URL and AI_API_KEY):
        return None
    ctx = "\n\n".join(
        f"[منبع {i+1}: {h[1]['book']} — {h[1]['chapter']}]\n{h[1]['text']}"
        for i, h in enumerate(hits[:3])
    )
    messages = [
        {"role": "system", "content": TUTOR_SYSTEM + "\n\nبخش‌های بازیابی‌شده:\n" + ctx},
    ]
    for h in req.history[-6:]:
        messages.append({"role": h.role, "content": h.content})
    messages.append({"role": "user", "content": req.message})
    body = json.dumps({"model": AI_MODEL, "messages": messages,
                       "temperature": 0.3, "max_tokens": 600}).encode("utf-8")
    r = urllib.request.Request(
        AI_API_URL, data=body,
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {AI_API_KEY}"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(r, timeout=25) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return data["choices"][0]["message"]["content"].strip()
    except Exception:
        return None


TUTOR_GREETING = (
    "سلام! من «استاد آموزش نمایشگاه» هستم 📚\n"
    "سؤالت را درباره طراحی غرفه، بودجه، میزبانی یا بازاریابی رویداد بپرس تا از روی کتاب‌های آموزشی ما جواب بدهم."
)


@app.get("/tutor/kb")
def tutor_kb():
    """فهرست کتاب‌ها و فصل‌ها برای سایدبار صفحه آموزش."""
    # روی Vercel فایل‌های PDF به‌صورت استاتیک از ریشه سایت سرو می‌شوند
    pdfs = {b["id"]: b["id"] + ".pdf" for b in KB_BOOKS}
    return {
        "books": [
            {
                "id": b["id"],
                "title": b["title"],
                "summary": b.get("summary", ""),
                "chapters": [c["title"] for c in b.get("chapters", [])],
                "chunks": sum(len(c.get("paragraphs", [])) for c in b.get("chapters", [])),
                "pdf": f"/kb/pdfs/{pdfs[b['id']]}" if b.get("id") in pdfs else None,
            }
            for b in KB_BOOKS
        ],
        "chunks": len(KB_CHUNKS),
    }





@app.post("/tutor/chat")
def tutor_chat(req: ChatRequest):
    """چت‌بات آموزشی RAG: بازیابی موشکافانه + پاسخ با ذکر منبع."""
    msg = req.message.strip()
    low = _norm_fa(msg)
    if not KB_CHUNKS:
        raise HTTPException(503, "پایگاه دانش خالی است؛ ابتدا متن را وارد کنید")
    if any(w in low for w in ["سلام", "درود", "hello", "hi"]) and len(low) < 12:
        return {"reply": TUTOR_GREETING, "engine": "rules", "sources": [], "hits": 0}

    hits = _kb_search(msg, k=4)
    sources = [
        {"book": h[1]["book"], "chapter": h[1]["chapter"], "score": h[0]}
        for h in hits
    ]
    if not hits:
        titles = "، ".join(b["title"] for b in KB_BOOKS[:4])
        reply = (
            "در کتاب‌های موجود پاسخ مستقیمی پیدا نکردم. "
            f"موضوع‌های موجود: {titles}. "
            "سؤال را با کلمات دیگری بپرسید یا به یکی از همین سرفصل‌ها نزدیک‌تر کنید."
        )
        return {"reply": reply, "engine": "rules", "sources": [], "hits": 0}

    llm = _tutor_llm(req, hits)
    if llm:
        reply = llm
        engine = "api"
    else:
        parts = ["بر اساس کتاب‌های آموزشی دیجی‌فیر:"]
        for i, h in enumerate(hits[:3], 1):
            parts.append(f"📖 {h[1]['chapter']}:\n{_trim(h[1]['text'])}")
        parts.append("سؤال عمیق‌تری دارید؟ بپرسید تا فصل مرتبط را برایتان باز کنم.")
        reply = "\n\n".join(parts)
        engine = "rag-rules"
    return {
        "reply": reply,
        "engine": engine,
        "hits": len(hits),
        "sources": sources[:3],
    }


class IngestRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    chapter: str = Field("", max_length=200)
    text: str = Field(..., min_length=30, max_length=20000)


@app.post("/tutor/ingest")
def tutor_ingest(req: IngestRequest, x_ingest_token: Optional[str] = Header(None)):
    """افزودن متن جدید به پایگاه دانش (اختیاری، با توکن در صورت تنظیم)."""
    need = os.getenv("INGEST_TOKEN", "").strip()
    if need and x_ingest_token != need:
        raise HTTPException(401, "توکن ورود نامعتبر است")
    paras = [p.strip() for p in re.split(r"\n\s*\n", req.text) if len(p.strip()) >= 30]
    if not paras:
        raise HTTPException(400, "متن باید دست‌کم یک پاراگراف ۳۰ نویسه‌ای داشته باشد")
    dst = KB_DIR / "custom.json"
    data = {"books": []}
    if dst.exists():
        try:
            data = json.loads(dst.read_text(encoding="utf-8"))
        except Exception:
            data = {"books": []}
    data["books"].append({
        "id": f"custom-{int(time.time())}",
        "title": req.title,
        "summary": "محتوای افزوده‌شده توسط کاربر",
        "chapters": [{"title": req.chapter or req.title, "paragraphs": paras}],
    })
    dst.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"ok": True, "paragraphs_added": len(paras), "note": "برای فعال‌شدن، Space را Factory Reboot کنید"}





# --- Vercel path shim -------------------------------------------------------
# بسته به نحوهٔ مسیریابی ورسل، درخواستها ممکن است با یا بدون پیشوند «/api» به
# تابع برسند؛ بنابراین همهٔ مسیرها را در هر دو شکل ثبت می‌کنیم.
from fastapi.routing import APIRoute as _APIRoute

for _r in list(app.routes):
    if isinstance(_r, _APIRoute) and not _r.path.startswith("/api"):
        app.router.routes.append(
            _APIRoute("/api" + _r.path, _r.endpoint, methods=list(_r.methods or []), name=_r.name)
        )

export type Issue = {
  id: number;
  severity: "fatal" | "error" | "warning";
  where: string;
  problem: string;
  error: string;
  fix: string;
};

export const ISSUES: Issue[] = [
  {
    id: 1,
    severity: "fatal",
    where: "requirements.txt",
    problem:
      "همه نسخه‌ها کامنت شده‌اند و بسته‌های سنگین/متضاد (torch, jupyter, panel, ollama, unstructured) با هم نصب می‌شوند.",
    error: "Unexpected job error / ERROR: ResolutionImpossible هنگام pip install در مرحله build",
    fix: "نسخه‌ها پین شدند، jupyter/panel/ollama/langchain-ollama حذف شدند و torch از ایندکس CPU نصب می‌شود.",
  },
  {
    id: 2,
    severity: "fatal",
    where: "iface.launch(...)",
    problem: "پارامتر server_ready_message در Gradio وجود ندارد.",
    error: "TypeError: Blocks.launch() got an unexpected keyword argument 'server_ready_message'",
    fix: "پارامتر حذف شد؛ پیام خوش‌آمد در description رابط نمایش داده می‌شود.",
  },
  {
    id: 3,
    severity: "error",
    where: "iface.launch(share=True)",
    problem: "share=True داخل Hugging Face Spaces پشتیبانی نمی‌شود و باعث خطای tunneling می‌شود.",
    error: "ValueError: share=True is not supported on Hugging Face Spaces",
    fix: "share=False شد و پورت ۷۸۶۰ روی 0.0.0.0 باقی ماند.",
  },
  {
    id: 4,
    severity: "fatal",
    where: "AutoModelForCausalLM.from_pretrained('meta-llama/Meta-Llama-3.1-8B-Instruct')",
    problem:
      "بارگذاری مدل ۸ میلیارد پارامتری روی Space رایگان (۱۶ گیگ رم، بدون GPU) غیرممکن است و مدل gated نیز هست.",
    error: "Killed / OSError: You are trying to access a gated repo (401)",
    fix: "به جای بارگذاری محلی، از InferenceClient (HF Router) استفاده می‌شود و در نبود توکن، پاسخ استخراجی برگردانده می‌شود.",
  },
  {
    id: 5,
    severity: "fatal",
    where: "assert HF_TOKEN",
    problem: "assert در زمان import اجرا می‌شود و کل اپ را قبل از بالا آمدن رابط از کار می‌اندازد.",
    error: "AssertionError: لطفاً متغیر محیطی HF_TOKEN را ست کنید",
    fix: "به هشدار غیرمسدودکننده تبدیل شد؛ اپ در حالت بدون LLM هم بالا می‌آید.",
  },
  {
    id: 6,
    severity: "error",
    where: "DATA_DIR = Path('/data')",
    problem: "مسیر /data فقط با Persistent Storage فعال قابل نوشتن است.",
    error: "PermissionError: [Errno 13] Permission denied: '/data'",
    fix: "مسیر از متغیر محیطی خوانده می‌شود و در صورت عدم دسترسی به /tmp/data برمی‌گردد؛ mkdir با parents=True.",
  },
  {
    id: 7,
    severity: "warning",
    where: "from langchain.vectorstores / .embeddings / .document_loaders import ...",
    problem: "این مسیرهای import در LangChain 0.2+ حذف شده‌اند.",
    error: "ImportError / LangChainDeprecationWarning: Importing FAISS from langchain is no longer supported",
    fix: "به langchain_community.* و langchain_huggingface.HuggingFaceEmbeddings مهاجرت داده شد.",
  },
  {
    id: 8,
    severity: "error",
    where: "FAISS.load_local(path, embeddings)",
    problem: "از نسخه ۰.۲ بارگذاری pickle نیازمند تأیید صریح است.",
    error: "ValueError: The de-serialization relies on loading a pickle file ... set allow_dangerous_deserialization=True",
    fix: "پارامتر allow_dangerous_deserialization=True اضافه شد.",
  },
  {
    id: 9,
    severity: "error",
    where: "WebBaseLoader(wiki_url)",
    problem: "نبود USER_AGENT و نبود مدیریت خطای شبکه، بوت اپ را در Space می‌شکند.",
    error: "USER_AGENT environment variable not set / requests.exceptions.HTTPError: 403",
    fix: "USER_AGENT ست شد و بارگذاری منابع داخل try/except با fallback به متن محلی قرار گرفت.",
  },
  {
    id: 10,
    severity: "error",
    where: "xls_url با نام فایل فارسی/متفاوت",
    problem: "نام فایل در URL با نام ذخیره‌شده یکی نیست و ممکن است 404 بدهد؛ خطا هم مدیریت نشده.",
    error: "requests.exceptions.HTTPError: 404 Client Error for url ... .xlsx",
    fix: "URL با quote انکد شد، دانلود در try/except با timeout انجام می‌شود و نبود فایل اپ را از کار نمی‌اندازد.",
  },
  {
    id: 11,
    severity: "warning",
    where: "retriever.get_relevant_documents(question)",
    problem: "این متد deprecated است.",
    error: "LangChainDeprecationWarning: The method BaseRetriever.get_relevant_documents was deprecated",
    fix: "به retriever.invoke(question) تغییر کرد.",
  },
  {
    id: 12,
    severity: "warning",
    where: "llm_pipe(prompt) و برش خروجی با output[len(prompt):]",
    problem: "با chat template مدل‌های instruct سازگار نیست و متن ناقص/تکراری برمی‌گرداند.",
    error: "خروجی شامل تکرار پرامپت یا رشته خالی",
    fix: "از chat completions با پیام‌های system/user استفاده شد.",
  },
];

export const FIXED_APP_PY = String.raw`import os
from pathlib import Path
from urllib.parse import quote

import requests
import gradio as gr

# FIX #7: imports migrated to the maintained packages
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import WebBaseLoader, UnstructuredExcelLoader
from langchain_community.vectorstores import FAISS
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_core.documents import Document
from huggingface_hub import InferenceClient

# FIX #9: WebBaseLoader refuses to run without a user agent
os.environ.setdefault("USER_AGENT", "exhibition-connector-rag/1.0")

# FIX #5: never crash at import time - degrade gracefully instead
HF_TOKEN = os.environ.get("HF_TOKEN")
if not HF_TOKEN:
    print("[warn] HF_TOKEN is not set - answers will fall back to extractive mode.")

LLM_MODEL = os.environ.get("LLM_MODEL", "meta-llama/Llama-3.1-8B-Instruct")
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

# FIX #6: /data only exists when persistent storage is enabled
DATA_DIR = Path(os.environ.get("DATA_DIR", "/data"))
try:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    (DATA_DIR / ".write-test").write_text("ok", encoding="utf-8")
    (DATA_DIR / ".write-test").unlink()
except OSError:
    DATA_DIR = Path("/tmp/data")
    DATA_DIR.mkdir(parents=True, exist_ok=True)
print(f"[info] data dir: {DATA_DIR}")

XLS_PATH = DATA_DIR / "iran_oil.xlsx"
XLS_URL = (
    "https://huggingface.co/spaces/sosa123454321/Exhibition-connector-rag1/resolve/main/"
    + quote("iran-oil_iran-oil_iran oil.xlsx")
)

FALLBACK_TEXT = (
    "نمایشگاه بین‌المللی نفت، گاز، پالایش و پتروشیمی ایران در محل دائمی نمایشگاه‌های تهران "
    "برگزار می‌شود. سالن‌های ۳۸ تا ۴۱ به شرکت‌های داخلی اختصاص دارد."
)


def load_documents():
    """FIX #10 + #9: every remote source is optional and wrapped in try/except."""
    docs = []

    try:
        if not XLS_PATH.exists():
            resp = requests.get(XLS_URL, timeout=60)
            resp.raise_for_status()
            XLS_PATH.write_bytes(resp.content)
        docs += UnstructuredExcelLoader(str(XLS_PATH), mode="elements").load()
    except Exception as exc:  # noqa: BLE001
        print(f"[warn] excel source skipped: {exc}")

    try:
        docs += WebBaseLoader("https://fa.wikipedia.org/wiki/صنعت_نفت_ایران").load()
    except Exception as exc:  # noqa: BLE001
        print(f"[warn] wiki source skipped: {exc}")

    if not docs:
        docs = [Document(page_content=FALLBACK_TEXT, metadata={"source": "fallback"})]
    return docs


embeddings = HuggingFaceEmbeddings(
    model_name=EMBED_MODEL,
    model_kwargs={"device": "cpu"},
    encode_kwargs={"normalize_embeddings": True},
)

index_path = DATA_DIR / "faiss_index"
if (index_path / "index.faiss").exists():
    # FIX #8: explicit opt-in is now mandatory
    vectorstore = FAISS.load_local(
        str(index_path), embeddings, allow_dangerous_deserialization=True
    )
else:
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    splits = splitter.split_documents(load_documents())
    vectorstore = FAISS.from_documents(splits, embeddings)
    vectorstore.save_local(str(index_path))

retriever = vectorstore.as_retriever(search_kwargs={"k": 4})

# FIX #4: call the hosted model instead of loading 8B weights in a free CPU Space
client = InferenceClient(api_key=HF_TOKEN) if HF_TOKEN else None

SYSTEM_PROMPT = (
    "شما یک دستیار هوشمند فارسی‌زبان هستید. فقط بر اساس متن مرتبط پاسخ بده "
    "و اگر اطلاعات کافی نبود بگو نمی‌دانم."
)
WELCOME_MESSAGE = (
    "سلام! من دستیار نمایشگاه هستم؛ درباره شرکت‌ها، غرفه‌ها و برنامه نمایشگاه بپرسید."
)


def rag_chain(question: str) -> str:
    if not question.strip():
        return "لطفاً یک سوال معتبر وارد کنید."

    docs = retriever.invoke(question)  # FIX #11
    context = "\n\n".join(d.page_content for d in docs)

    if client is None:
        return "HF_TOKEN تنظیم نشده است. متن مرتبط یافت‌شده:\n\n" + context[:1200]

    try:
        # FIX #12: chat template instead of raw text-generation + string slicing
        completion = client.chat.completions.create(
            model=LLM_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"سوال: {question}\n\nمتن مرتبط:\n{context}"},
            ],
            max_tokens=512,
            temperature=0.3,
        )
        return completion.choices[0].message.content.strip()
    except Exception as exc:  # noqa: BLE001
        return f"خطا در فراخوانی مدل: {exc}\n\nمتن مرتبط:\n{context[:800]}"


demo = gr.Interface(
    fn=rag_chain,
    inputs=gr.Textbox(lines=2, placeholder="سوال خود را اینجا وارد کنید..."),
    outputs=gr.Textbox(label="پاسخ", rtl=True),
    title="هوش مصنوعی پاسخگو به سوالات نمایشگاه",
    description=WELCOME_MESSAGE,
)

if __name__ == "__main__":
    # FIX #2 + #3: no server_ready_message, no share=True on Spaces
    demo.launch(server_name="0.0.0.0", server_port=7860)
`;

export const FIXED_REQUIREMENTS = `# FIX #1: pinned, conflict-free and CPU-only
--extra-index-url https://download.pytorch.org/whl/cpu

gradio==5.29.0
huggingface_hub==0.30.2
langchain==0.3.25
langchain-core==0.3.59
langchain-community==0.3.24
langchain-text-splitters==0.3.8
langchain-huggingface==0.1.2
sentence-transformers==3.4.1
torch==2.6.0
transformers==4.51.3
faiss-cpu==1.10.0
unstructured[xlsx]==0.16.11
openpyxl==3.1.5
beautifulsoup4==4.12.3
requests==2.32.3
numpy==1.26.4

# removed: jupyter, panel, ollama, langchain-ollama, aiohttp pin (pip resolver conflicts)
`;

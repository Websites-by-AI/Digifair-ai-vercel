/**
 * مدرسه دیجی‌فیر — چت‌بات آموزشی RAG
 * بازیابی: از /tutor/kb + /tutor/chat سرویس digifair-ai
 */
(function () {
  "use strict";
  var AI_BASE = window.DF_AI_BASE || "";
  var TIMEOUT = 12000;

  /* ---------- css اختصاصی صفحه ---------- */
  var css =
    ".df-tutor{display:grid;gap:20px;grid-template-columns:1fr}" +
    "@media(min-width:900px){.df-tutor{grid-template-columns:280px 1fr;align-items:start}}" +
    ".df-tutor-panel{display:flex;flex-direction:column}" +
    ".df-tutor-msgs{min-height:320px;max-height:480px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:4px 2px}" +
    ".df-t-msg{max-width:88%;padding:11px 14px;border-radius:14px;line-height:2;font-size:13px;white-space:pre-line}" +
    ".df-t-user{background:var(--red);color:#fff;align-self:flex-start;border-bottom-left-radius:4px}" +
    ".df-t-bot{background:var(--line-2,#fafafa);border:1px solid var(--line);align-self:flex-start;border-bottom-right-radius:4px}" +
    ".df-t-src{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}" +
    ".df-t-src span{background:var(--red-faint);color:var(--red-dark);border:1px solid var(--red-soft);" +
    "border-radius:999px;padding:3px 10px;font-size:10px;font-weight:800}" +
    ".df-t-src b{font-size:9.5px;color:var(--red);margin-inline-start:4px}" +
    ".df-tutor-sugs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}" +
    ".df-tutor-sugs button{border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:7px 14px;" +
    "font-size:11.5px;font-weight:800;color:var(--ink-2);cursor:pointer;transition:.15s}" +
    ".df-tutor-sugs button:hover{border-color:var(--red);color:var(--red)}" +
    ".df-tutor-form{display:flex;gap:10px}" +
    ".df-tutor-form input{flex:1;border:1.5px solid var(--line);border-radius:12px;padding:12px 15px;" +
    "font-size:13px;font-weight:600;background:var(--line-2,#fafafa)}" +
    ".df-tutor-form input:focus{outline:none;border-color:var(--red);background:#fff}" +
    ".df-kb-b{border-bottom:1px dashed var(--line);padding:10px 0}" +
    ".df-kb-b:last-child{border-bottom:0}" +
    ".df-kb-b h4{font-size:12.5px;font-weight:900;display:flex;gap:6px;align-items:center}" +
    ".df-kb-b ul{padding-right:16px;margin-top:6px}" +
    ".df-kb-b li{font-size:11px;color:var(--zinc);line-height:2;list-style:disc}" +
    ".df-kb-b small{color:var(--zinc);font-size:10px}" +
    "@media(max-width:640px){.df-tutor{grid-template-columns:1fr}#df-kb-panel{order:2}}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  DF.boot("آموزش");

  var msgs = document.getElementById("df-msgs");
  var sugs = document.getElementById("df-sugs");
  var form = document.getElementById("df-form");
  var inp = document.getElementById("df-in");
  var history = [];
  var idle = true;

  document.getElementById("df-kb-ic").innerHTML = DF.icon("book", "df-ic-sm");
  document.getElementById("df-send-ic").innerHTML = DF.icon("search", "df-ic-sm");

  function post(path, body) {
    return new Promise(function (resolve) {
      var ctl = new AbortController();
      var t = setTimeout(function () { ctl.abort(); }, TIMEOUT);
      fetch(AI_BASE + "/api" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctl.signal,
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(resolve)
        .catch(function () { resolve(null); })
        .finally(function () { clearTimeout(t); });
    });
  }

  function addMsg(text, who, sources) {
    var d = document.createElement("div");
    d.className = "df-t-msg df-t-" + who;
    d.textContent = text;
    if (sources && sources.length) {
      var s = document.createElement("div");
      s.className = "df-t-src";
      s.innerHTML = sources.map(function (x) {
        return "<span>📖 " + x.chapter + "<b>" + x.book + "</b></span>";
      }).join("");
      d.appendChild(s);
    }
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function addSug(text) {
    var b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.onclick = function () { inp.value = text; form.dispatchEvent(new Event("submit")); };
    sugs.appendChild(b);
  }

  /* ---------- بارگذاری کتاب‌خانه ---------- */
  fetch(AI_BASE + "/api/tutor/kb").then(function (r) { return r.ok ? r.json() : null; }).then(function (kb) {
    if (!kb || !kb.books || !kb.books.length) {
      document.getElementById("df-kb-meta").textContent = "سرویس آموزش در دسترس نیست؛ کتاب‌ها بعداً بارگذاری می‌شوند.";
      return;
    }
    var total = kb.chunks;
    document.getElementById("df-kb-meta").textContent =
      kb.books.length.toLocaleString("fa-IR") + " کتاب • " + total.toLocaleString("fa-IR") + " بخش آموزشی";
    document.getElementById("df-kb-list").innerHTML = kb.books.map(function (b) {
      var pdf = b.pdf
        ? '<a class="df-ai-chip" style="display:inline-block;margin-top:6px" href="' + AI_BASE + b.pdf + '" target="_blank" rel="noreferrer">⬇️ دانلود PDF کتاب</a>'
        : "";
      return '<div class="df-kb-b"><h4>' + DF.icon("book", "df-ic-xs") + " " + b.title + "</h4>" +
        "<small>" + b.summary + "</small>" +
        "<ul>" + b.chapters.map(function (c) { return "<li>" + c + "</li>"; }).join("") + "</ul>" + pdf + "</div>";
    }).join("");
  }).catch(function () {});

  /* ---------- پیام اول + پیشنهادها ---------- */
  addMsg(
    "سلام، به مدرسه دیجی‌فیر خوش آمدید 📚✨\n" +
    "من «استاد نمایشگاه» هستم؛ سؤالتان را درباره حضور در نمایشگاه‌ها بپرسید تا از روی کتاب‌های آموزشی جواب بدهم و منبعش را هم نشان دهم.",
    "bot"
  );
  ["چطور جای غرفه را انتخاب کنم؟", "نورپردازی غرفه چه اصولی دارد؟", "بعد از نمایشگاه چطور پیگیری فروش کنم؟", "بودجه نمایشگاه را چطور برآورد کنم؟"]
    .forEach(addSug);

  /* ---------- ارسال ---------- */
  form.onsubmit = function (e) {
    e.preventDefault();
    if (!idle) return;
    var q = inp.value.trim();
    if (!q) return;
    inp.value = "";
    addMsg(q, "user");
    history.push({ role: "user", content: q });

    idle = false;
    var t = document.createElement("div");
    t.className = "df-t-msg df-t-bot";
    t.textContent = "در حال جستجو در کتاب‌ها…";
    msgs.appendChild(t);
    msgs.scrollTop = msgs.scrollHeight;

    post("/tutor/chat", { message: q, history: history.slice(-6) }).then(function (res) {
      t.remove();
      idle = true;
      if (res && res.reply) {
        addMsg(res.reply, "bot", res.sources);
        history.push({ role: "assistant", content: res.reply });
      } else {
        addMsg("سرویس آموزش فعلاً در دسترس نیست. بعداً دوباره امتحان کنید یا از دکمه واتس‌اپ با کارشناس صحبت کنید.", "bot");
      }
    });
  };
})();

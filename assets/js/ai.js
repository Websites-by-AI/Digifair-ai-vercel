/**
 * دیجی‌فیر AI — ویجت‌های هوش مصنوعی
 * =================================
 * ماژول ۱: چت‌بات فروش فارسی (حباب پایین-چپ)
 * ماژول ۲: جستجوی هوشمند (باکس داخل هدر، با fallback به جستجوی کلاسیک)
 * ماژول ۳: پیشنهادگر «خریداران این را هم گرفتند» (صفحه محصول و سبد خرید)
 *
 * سرویس:  https://YOUR-SPACE.hf.space   ← پس از دیپلوی عوض شود
 */
(function () {
  "use strict";
  var AI_BASE = ""; // روی Vercel: همان دومین + /api
  window.DF_AI_BASE = AI_BASE;
  var TIMEOUT = 9000;

  /* ---------------- injection CSS (کمیِ لازم، بقیه در style.css) ---------------- */
  var css =
    ".df-ai-btn{position:fixed;left:18px;bottom:18px;z-index:60;width:56px;height:56px;border-radius:50%;" +
    "border:0;background:var(--red);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;" +
    "box-shadow:0 8px 24px rgba(220,38,38,.35);transition:.2s}" +
    ".df-ai-btn:hover{transform:translateY(-3px)}" +
    ".df-ai-p{position:fixed;left:18px;bottom:84px;z-index:60;width:340px;max-width:calc(100vw - 36px);" +
    "background:#fff;border:1.5px solid var(--line);border-radius:16px;box-shadow:var(--shadow-lg,0 12px 40px rgba(0,0,0,.16));" +
    "display:none;flex-direction:column;overflow:hidden;font-size:13px}" +
    ".df-ai-p.df-ai-open{display:flex}" +
    ".df-ai-h{background:var(--red);color:#fff;padding:12px 14px;font-weight:900;display:flex;align-items:center;gap:8px}" +
    ".df-ai-h small{font-weight:600;opacity:.85;margin-inline-start:auto;font-size:10.5px}" +
    ".df-ai-m{height:280px;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:var(--line-2,#fafafa)}" +
    ".df-ai-b{max-width:86%;padding:8px 12px;border-radius:12px;line-height:1.9;white-space:pre-line}" +
    ".df-ai-bot{background:#fff;border:1px solid var(--line)}.df-ai-me{background:var(--red);color:#fff;align-self:flex-start}" +
    ".df-ai-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line)}" +
    ".df-ai-f input{flex:1;border:1.5px solid var(--line);border-radius:10px;padding:9px 12px;font-size:12.5px;font-weight:600}" +
    ".df-ai-f input:focus{outline:none;border-color:var(--red)}" +
    ".df-ai-f button{background:var(--red);color:#fff;border:0;border-radius:10px;padding:9px 14px;font-weight:900;cursor:pointer}" +
    ".df-ai-chip{display:block;background:var(--red-faint);border:1px solid var(--red-soft);border-radius:10px;padding:7px 10px;margin-top:6px;font-size:11.5px;font-weight:700;color:var(--red-dark);text-decoration:none}" +
    ".df-ai-chip:hover{border-color:var(--red)}" +
    ".df-ai-modes{display:flex;gap:6px;padding:8px 12px;background:var(--red-faint);border-bottom:1px solid var(--line)}" +
    ".df-ai-mode{flex:1;border:1.5px solid var(--line);background:#fff;border-radius:999px;padding:6px 10px;" +
    "font-size:11px;font-weight:900;color:var(--ink-2);cursor:pointer;transition:.15s}" +
    ".df-ai-mode.on{background:var(--red);color:#fff;border-color:var(--red)}" +
    ".df-ai-srcs{margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);display:flex;flex-direction:column;gap:4px}" +
    ".df-ai-srcs span{font-size:10px;font-weight:800;color:var(--red-dark);background:var(--red-faint);" +
    "border-radius:8px;padding:3px 8px;align-self:flex-start}" +
    ".df-ai-tog{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;color:var(--zinc);cursor:pointer;user-select:none}" +
    ".df-ai-tog.on{color:var(--red)}" +
    ".df-ai-recs{margin-top:18px}" +
    ".df-ai-recs h4{font-size:13px;font-weight:900;margin-bottom:10px;display:flex;align-items:center;gap:6px;color:var(--ink-2)}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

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

  function chipLink(text) {
    var m = text.match(/^[—\-]?\s*(.+?)\s*—/);
    var name = (m ? m[1] : text).trim();
    var hit = null;
    (window.DF_DATA ? DF_DATA.PRODUCTS : []).forEach(function (p) {
      if (!hit && (text.indexOf(p.name.split("—")[0].trim()) !== -1 || text.indexOf(p.name) !== -1)) hit = p;
    });
    return hit ? "product.html?id=" + hit.id : "search.html?q=" + encodeURIComponent(name.split("—")[0].slice(0, 30));
  }

  /* ================== ۱) چت‌بات ================== */
  var history = [];
  function initChat() {
    var btn = document.createElement("button");
    btn.className = "df-ai-btn";
    btn.setAttribute("aria-label", "دستیار هوشمند");
    btn.innerHTML =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/><path d="M5 16l.7 1.8L7.5 18.5l-1.8.7L5 21l-.7-1.8L2.5 18.5l1.8-.7z"/></svg>';
    document.body.appendChild(btn);

    var p = document.createElement("div");
    p.className = "df-ai-p";
    p.setAttribute("dir", "rtl");
    p.innerHTML =
      '<div class="df-ai-h">✨ دستیار هوشمند دیجی‌فیر <small id="df-ai-mode-lbl">فروش خدمات نمایشگاه</small></div>' +
      '<div class="df-ai-modes" id="df-ai-modes">' +
        '<button type="button" class="df-ai-mode on" data-mode="shop">🛒 فروش</button>' +
        '<button type="button" class="df-ai-mode" data-mode="tutor">📚 آموزش RAG</button>' +
      "</div>" +
      '<div class="df-ai-m" id="df-ai-m"></div>' +
      '<form class="df-ai-f" id="df-ai-f"><input id="df-ai-in" placeholder="مثلاً: برای غرفه ۱۲ متری چی پیشنهاد می‌دی؟" autocomplete="off"><button type="submit">➤</button></form>';
    document.body.appendChild(p);

    /* --- سوئیچ دو حالته: فروش ↔ استاد آموزش (RAG) --- */
    var mode = "shop";
    var modeBtns = p.querySelectorAll(".df-ai-mode");
    var modeLbl = p.querySelector("#df-ai-mode-lbl");
    for (var mi = 0; mi < modeBtns.length; mi++) {
      (function (b) {
        b.onclick = function () {
          mode = b.getAttribute("data-mode");
          for (var j = 0; j < modeBtns.length; j++) modeBtns[j].classList.toggle("on", modeBtns[j] === b);
          modeLbl.textContent = mode === "tutor" ? "استاد آموزش (RAG کتاب‌ها)" : "فروش خدمات نمایشگاه";
          box.innerHTML = "";
          greet();
        };
      })(modeBtns[mi]);
    }

    var box = p.querySelector("#df-ai-m");
    function add(text, me, products, sources) {
      var b = document.createElement("div");
      b.className = "df-ai-b " + (me ? "df-ai-me" : "df-ai-bot");
      b.textContent = text;
      if (products && products.length) {
        products.forEach(function (pr) {
          var a = document.createElement("a");
          a.className = "df-ai-chip";
          a.href = chipLink(pr.text);
          a.textContent = "🛒 " + pr.text.split("—")[0].trim();
          b.appendChild(a);
        });
      }
      if (sources && sources.length) {
        var s = document.createElement("div");
        s.className = "df-ai-srcs";
        s.innerHTML = sources.map(function (x) {
          return "<span>📖 " + x.chapter + " — " + x.book + "</span>";
        }).join("");
        b.appendChild(s);
      }
      box.appendChild(b);
      box.scrollTop = box.scrollHeight;
    }
    function greet() {
      if (!box.children.length)
        add(mode === "tutor"
          ? "به حالت آموزش آمدی 📚 سؤالت را درباره نمایشگاه‌ها بپرس تا از روی متن کتاب‌ها (با ذکر منبع فصل و کتاب) جواب بدهم."
          : "سلام! من دستیار هوشمند دیجی‌فیرم ✨ برای خدمات نمایشگاه (غرفه، تجهیزات، چاپ، پذیرایی) هر سؤالی دارید بپرسید.");
    }
    btn.onclick = function () { p.classList.toggle("df-ai-open"); greet(); };

    p.querySelector("#df-ai-f").onsubmit = function (e) {
      e.preventDefault();
      var inp = p.querySelector("#df-ai-in");
      var msg = inp.value.trim();
      if (!msg) return;
      inp.value = "";
      add(msg, true);
      history.push({ role: "user", content: msg });
      var thinking = document.createElement("div");
      thinking.className = "df-ai-b df-ai-bot";
      thinking.textContent = "در حال فکر کردن…";
      box.appendChild(thinking);
      post(mode === "tutor" ? "/tutor/chat" : "/chat", { message: msg, history: history.slice(-6) }).then(function (res) {
        thinking.remove();
        if (res && res.reply) {
          add(res.reply, false, res.products, res.sources);
          history.push({ role: "assistant", content: res.reply });
        } else {
          add(mode === "tutor"
            ? "اتصال استاد آموزش برقرار نشد؛ دوباره امتحان کنید یا در واتس‌اپ بپرسید."
            : "اتصال سرویس هوشمند برقرار نشد؛ می‌توانید از دکمه واتس‌اپ پایین-راست با کارشناس صحبت کنید.");
        }
      });
    };
  }

  /* ================== ۲) جستجوی هوشمند ================== */
  function initSearch() {
    var form = document.querySelector(".df-search");
    if (!form) return;
    var tog = document.createElement("label");
    tog.className = "df-ai-tog";
    tog.innerHTML = '<input type="checkbox" style="accent-color:#dc2626"> ✨ جستجوی هوشمند';
    try {
      form.parentElement.insertBefore(tog, form.nextSibling);
    } catch (e) { form.appendChild(tog); }
    form.addEventListener("submit", function (e) {
      if (!tog.classList.contains("on")) return; // جستجوی کلاسیک
      e.preventDefault();
      var q = form.querySelector("input[name=q]").value.trim();
      if (q) location.href = "search.html?q=" + encodeURIComponent(q) + "&ai=1";
    });
    tog.querySelector("input").onchange = function () {
      tog.classList.toggle("on", this.checked);
    };

    // اگر search.html با ai=1 آمده، نتایج را با سرویس عوض کن
    if (location.pathname.indexOf("search.html") !== -1) {
      var sp = new URLSearchParams(location.search);
      if (sp.get("ai") === "1" && sp.get("q")) {
        var host = document.getElementById("df-results");
        var cnt = document.getElementById("df-count");
        post("/search", { query: sp.get("q") }).then(function (res) {
          if (!res || !res.results || !res.results.length) return; // fallback کلاسیک می‌ماند
          var cards = res.results.map(function (r) {
            var p = (window.DF_DATA ? DF_DATA.PRODUCTS : []).filter(function (x) { return r.text.indexOf(x.name) !== -1; })[0];
            return p ? DF.cardHtml(p) : "";
          }).join("");
          if (cards) {
            host.innerHTML = cards;
            if (cnt) cnt.textContent = "✨ " + res.results.length.toLocaleString("fa-IR") + " نتیجه هوشمند («" + sp.get("q") + "»)";
          }
        });
      }
    }
  }

  /* ================== ۳) پیشنهادگر ================== */
  function initRecommender() {
    var pid = null, host = null;
    if (location.pathname.indexOf("product.html") !== -1) {
      pid = new URLSearchParams(location.search).get("id");
      var rel = document.getElementById("df-related");
      if (pid && rel) host = rel.parentElement;
    } else if (location.pathname.indexOf("cart.html") !== -1) {
      var first = (DF.cart()[0] || {}).id;
      if (!first) return;
      pid = first;
      host = document.getElementById("df-cart-root");
    }
    if (!pid || !host) return;
    post("/recommend", { product_id: pid }).then(function (res) {
      if (!res || !res.also_bought || !res.also_bought.length) return;
      var html = res.also_bought.map(function (r) {
        return '<a class="df-ai-chip" href="' + chipLink(r.text) + '">🛍️ ' + r.text.split("—")[0].trim() + "</a>";
      }).join("");
      var box = document.createElement("div");
      box.className = "df-ai-recs";
      box.innerHTML = "<h4>✨ خریداران این را هم گرفتند</h4>" + html;
      host.appendChild(box);
    });
  }

  function start() { initChat(); initSearch(); initRecommender(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/**
 * دیجی‌فیر — runtime مشترک (قالب، سبد خرید، ورود، ابزارها)
 * Shared layout + cart + auth + helpers for the static Digifair-like shop.
 */
(function () {
  "use strict";
  var D = window.DF_DATA;

  /* ---------------- Persian number format ---------------- */
  function fanum(n) {
    return Number(n).toLocaleString("fa-IR");
  }
  window.DF_faNum = fanum;

  /* ---------------- Logo (inline SVG) ---------------- */
  function logoSvg(h) {
    h = h || 34;
    return (
      '<span class="df-logo" style="height:' + h + 'px">' +
      '<svg viewBox="0 0 44 44" width="' + h + '" height="' + h + '" aria-hidden="true">' +
      '<rect x="1" y="1" width="42" height="42" rx="11" fill="#dc2626"/>' +
      '<path d="M22 10l7.2 7.2a10.1 10.1 0 0 1 0 14.3L22 38.1l-7.2-6.6a10.1 10.1 0 0 1 0-14.3z" fill="#fff" opacity=".16"/>' +
      '<path d="M13 30.5V13.5h7.4c2.4 0 4.4 1 5.8 2.7a9.6 9.6 0 0 1 0 11.6c-1.4 1.7-3.4 2.7-5.8 2.7zm3.8-3.4h3.3c3.2 0 5-2.1 5-5.1s-1.8-5.1-5-5.1h-3.3z" fill="#fff"/>' +
      "</svg>" +
      '<span class="df-logo-text">دیجی‌فیر</span>' +
      "</span>"
    );
  }

  /* ---------------- Icons (minimal inline set) ---------------- */
  var IC = {
    cart: '<path d="M6 6h2l2.6 12.2a2 2 0 0 0 2 1.8h7.9a2 2 0 0 0 2-1.6L24 9H8"/><circle cx="13" cy="21" r="1"/><circle cx="21" cy="21" r="1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    home: '<path d="m3 11 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-8h6v8"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.96.4 1.9.8 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.4 1.8.7 2.8.8A2 2 0 0 1 22 16.9z"/>',
    whatsapp: '<path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2z"/><path d="M8.5 8.2c.3-.7.6-.7 1-.7h.8c.2 0 .5 0 .8.6l1 2.2c.1.3.1.5-.1.7l-.7.9c-.2.2-.2.5-.1.7.7 1.3 1.9 2.4 3.2 3 .3.2.5.1.7-.1l.9-1c.2-.2.4-.3.7-.2l2.2 1.1c.5.3.6.5.6.8 0 .9-.6 2-1.6 2.3-.9.3-2 .1-4.3-.9a15 15 0 0 1-5.6-4.5c-1.7-2.1-1.3-3.9-.5-4.9z"/>',
    telegram: '<path d="m22 2-20 8.8 5.7 2L10 20l3.7-4.3 5 3.7z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m3 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    tag: '<path d="M4 4h6l10 10-6 6L4 10z"/><circle cx="8.5" cy="8.5" r="1.5"/>',
    star: '<path d="m12 2 3 6.6 7 .9-5.2 4.9 1.4 7L12 17.8 5.8 21.4l1.4-7L2 9.5l7-.9z"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4v-9a8 8 0 0 1 8-8h1a8 8 0 0 1 8 9z"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="m19 12-7 7-7-7m7 7V4"/>',
    hammer: '<path d="m15 12-8.5 8.5a2.12 2.12 0 1 1-3-3L12 9"/><path d="M17.6 14.1 19 12.7a1 1 0 0 0 0-1.4l-3.3-3.3a1 1 0 0 0-1.4 0l-1.4 1.4"/><path d="m14 6 4 4"/>',
    screen: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    cup: '<path d="M17 8h1a3 3 0 1 1 0 6h-1"/><path d="M4 5h13v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/>',
    chair: '<path d="M6 10h12v4a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path d="M8 10V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v5M6 20v-3m12 3v-3"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17.5" cy="9" r="2.6"/><path d="M15.5 14.8c3 .6 5 2.5 5 5.2"/>',
    truck: '<path d="M1 5h14v10H1z"/><path d="M15 8h4l4 4v3h-8z"/><circle cx="6" cy="17.5" r="2"/><circle cx="18" cy="17.5" r="2"/>',
    camera: '<rect x="2" y="6" width="20" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><circle cx="18.5" cy="9.5" r="1"/>',
    box: '<path d="M21 8v8a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8z"/><path d="m3 8 9 5 9-5M12 13v9"/>',
    layers: '<path d="m12 2 10 5.5-10 5.5L2 7.5z"/><path d="m2 12.5 10 5.5 10-5.5"/>',
    chart: '<path d="M3 3v18h18"/><path d="m8 16 3.5-5 3 3L19 8"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15A2.5 2.5 0 0 0 6.5 22H20"/><path d="M9 7h7M9 11h5"/>',
  };
  function icon(name, cls) {
    var p = IC[name] || "";
    return (
      '<svg class="' + (cls || "df-ic") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      p + "</svg>"
    );
  }
  window.DF_icon = icon;

  /* ---------------- Cart store (localStorage) ---------------- */
  var CART_KEY = "df_cart_v1";
  function cart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    document.dispatchEvent(new CustomEvent("df:cart"));
  }
  function cartCount() { return cart().reduce(function (s, i) { return s + i.qty; }, 0); }
  function cartTotal() {
    return cart().reduce(function (s, i) {
      var p = D.byId(i.id); return s + (p ? p.price * i.qty : 0);
    }, 0);
  }
  function cartAdd(id, qty) {
    var items = cart(), found = false;
    items.forEach(function (i) { if (i.id === id) { i.qty += qty; found = true; } });
    if (!found) items.push({ id: id, qty: qty });
    saveCart(items);
  }
  function cartSet(id, qty) {
    var items = cart().filter(function (i) { return i.id !== id; });
    if (qty > 0) items.push({ id: id, qty: qty });
    saveCart(items);
  }
  function cartClear() { saveCart([]); }

  /* ---------------- Auth store (demo, localStorage) ---------------- */
  var USER_KEY = "df_user_v1";
  function user() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch (e) { return null; }
  }
  function login(name, phone) { localStorage.setItem(USER_KEY, JSON.stringify({ name: name, phone: phone })); document.dispatchEvent(new CustomEvent("df:user")); }
  function logout() { localStorage.removeItem(USER_KEY); document.dispatchEvent(new CustomEvent("df:user")); }

  /* ---------------- Toast ---------------- */
  function toast(msg, ok) {
    var root = document.getElementById("df-toast-root");
    if (!root) return;
    var el = document.createElement("div");
    el.className = "df-toast " + (ok === false ? "df-toast-err" : "");
    el.innerHTML = icon(ok === false ? "x" : "check", "df-ic-sm") + "<span>" + msg + "</span>";
    root.appendChild(el);
    setTimeout(function () { el.classList.add("df-toast-out"); setTimeout(function () { el.remove(); }, 350); }, 2600);
  }

  /* ---------------- Header + footer + floating widget ---------------- */
  function renderHeader(active) {
    var u = user();
    var host = document.getElementById("df-header");
    if (!host) return;
    var items = [
      ["index.html", "خانه", "home"],
      ["categories.html", "دسته‌بندی", "grid"],
      ["tutor.html", "آموزش", "book"],
      ["search.html", "جستجو", "search"],
      ["cart.html", "سبد خرید", "cart"],
      [u ? "cart.html" : "login.html", u ? u.name : "ورود", "user"],
    ];
    var nav = items
      .map(function (it) {
        var isCur = active === it[1] || (active === it[0]);
        var badge = "";
        if (it[1] === "سبد خرید" && cartCount() > 0)
          badge = '<span class="df-cart-badge">' + fanum(cartCount()) + "</span>";
        return (
          '<a class="df-nav-item' + (isCur ? " df-nav-active" : "") + '" href="' + it[0] + '">' +
          icon(it[2], "df-ic-sm") + "<span>" + it[1] + "</span>" + badge + "</a>"
        );
      })
      .join("");
    host.innerHTML =
      '<div class="df-topbar"><div class="df-container df-topbar-in">' +
      '<span>' + icon("pin", "df-ic-xs") + D.SITE.address + "</span>" +
      '<a href="tel:' + D.SITE.phoneTel + '" class="df-topbar-phone">' + icon("phone", "df-ic-xs") + D.SITE.phoneDisplay + "</a>" +
      "</div></div>" +
      '<header class="df-header"><div class="df-container df-header-in">' +
      '<a href="index.html">' + logoSvg(38) + "</a>" +
      '<form class="df-search" action="search.html" method="get" role="search">' +
      icon("search", "df-ic-sm df-search-ic") +
      '<input name="q" placeholder="جستجوی خدمت، کالا یا دسته…">' +
      '<button type="submit">جستجو</button></form>' +
      '<nav class="df-nav">' + nav + "</nav>" +
      "</div></header>";
  }

  function renderFooter() {
    var host = document.getElementById("df-footer");
    if (!host) return;
    host.innerHTML =
      '<footer class="df-footer"><div class="df-container">' +
      '<div class="df-footer-grid">' +
      "<div>" + logoSvg(40) +
      '<p class="df-footer-slogan">' + D.SITE.slogan + "</p>" +
      '<div class="df-footer-meta"><span class="df-ver">' + D.SITE.version + "</span></div></div>" +
      '<div><h4>دیجی‌فیر</h4><ul>' +
      '<li><a href="index.html">خانه</a></li>' +
      '<li><a href="tutor.html">آموزش (مدرسه)</a></li>' +
      '<li><a href="about.html">درباره ما</a></li>' +
      '<li><a href="contact.html">تماس با ما</a></li>' +
      '<li><a href="rules.html">آیین‌نامه</a></li></ul></div>' +
      '<div><h4>دسته‌بندی‌های پرکاربرد</h4><ul>' +
      D.CATEGORIES.slice(0, 4).map(function (c) {
        return '<li><a href="category.html?cat=' + c.id + '">' + c.title + "</a></li>";
      }).join("") +
      "</ul></div>" +
      '<div><h4>تماس</h4><ul class="df-footer-contact">' +
      '<li><a href="tel:' + D.SITE.phoneTel + '">' + icon("phone", "df-ic-sm") + D.SITE.phoneDisplay + "</a></li>" +
      '<li><a href="' + D.SITE.whatsapp + '" target="_blank" rel="noreferrer">' + icon("whatsapp", "df-ic-sm") + "واتس‌اپ " + D.SITE.mobile + "</a></li>" +
      '<li><a href="mailto:' + D.SITE.email + '">' + icon("mail", "df-ic-sm") + D.SITE.email + "</a></li>" +
      '<li><a href="' + D.SITE.instagram + '" target="_blank" rel="noreferrer">' + icon("instagram", "df-ic-sm") + "اینستاگرام کیافیِر تراف</a></li>" +
      "</ul></div>" +
      "</div>" +
      '<div class="df-footer-badges">' +
      '<a class="df-enamad" href="#" title="نماد اعتماد الکترونیکی">' + eramadSvg() + "<span>نماد اعتماد الکترونیکی</span></a>" +
      '<span class="df-enamad">' + sslSvg() + "<span>اتصال امن SSL</span></span>" +
      "</div>" +
      '<div class="df-footer-bottom">' +
      "<span>" + D.SITE.slogan + "</span>" +
      "<span>کلیه حقوق این وبسایت متعلق به " + D.SITE.owner + " است.</span>" +
      "</div></div></footer>";
  }

  function eramadSvg() {
    return (
      '<svg viewBox="0 0 40 40" class="df-badge-svg"><circle cx="20" cy="20" r="18" fill="none" stroke="#dc2626" stroke-width="2.5"/>' +
      '<path d="M20 10l2.8 6 6.4.8-4.7 4.4 1.2 6.4-5.7-3.2-5.7 3.2 1.2-6.4-4.7-4.4 6.4-.8z" fill="#dc2626"/></svg>'
    );
  }
  function sslSvg() {
    return (
      '<svg viewBox="0 0 40 40" class="df-badge-svg"><rect x="8" y="12" width="24" height="18" rx="4" fill="none" stroke="#16a34a" stroke-width="2.5"/>' +
      '<path d="M15 12V9a5 5 0 0 1 10 0v3" fill="none" stroke="#16a34a" stroke-width="2.5"/><circle cx="20" cy="21" r="2.5" fill="#16a34a"/></svg>'
    );
  }

  function renderFloating() {
    var host = document.getElementById("df-floating");
    if (!host) return;
    host.innerHTML =
      '<div class="df-float-root">' +
      '<div class="df-float-menu" id="df-float-menu">' +
      '<a href="' + D.SITE.whatsapp + '" target="_blank" rel="noreferrer" class="df-float-item df-float-wa">' + icon("whatsapp", "df-ic") + "<span>واتس‌اپ</span></a>" +
      '<a href="' + D.SITE.telegram + '" target="_blank" rel="noreferrer" class="df-float-item df-float-tg">' + icon("telegram", "df-ic") + "<span>تلگرام</span></a>" +
      '<a href="tel:' + D.SITE.phoneTel + '" class="df-float-item df-float-tel">' + icon("phone", "df-ic") + "<span>تماس تلفنی</span></a>" +
      '<a href="' + D.SITE.instagram + '" target="_blank" rel="noreferrer" class="df-float-item df-float-ig">' + icon("instagram", "df-ic") + "<span>اینستاگرام</span></a>" +
      "</div>" +
      '<button class="df-float-btn" id="df-float-btn" aria-label="ارتباط سریع">' + icon("chat", "df-ic-lg") + '<span class="df-float-pulse"></span></button>' +
      "</div>";
    var btn = document.getElementById("df-float-btn");
    btn.addEventListener("click", function () { host.classList.toggle("df-float-open"); });
    document.addEventListener("click", function (e) {
      if (!host.contains(e.target)) host.classList.remove("df-float-open");
    });
  }

  /* ---------------- Boot ---------------- */
  function boot(active) {
    document.body.insertAdjacentHTML("afterbegin", '<div id="df-toast-root"></div>');
    renderHeader(active);
    renderFooter();
    renderFloating();
    document.addEventListener("df:cart", function () {
      var b = document.querySelector(".df-cart-badge");
      var cnt = cartCount();
      if (b) { b.textContent = fanum(cnt); b.style.display = cnt > 0 ? "" : "none"; }
      else if (cnt > 0) renderHeader(active);
    });
  }

  /* ---------------- shared product card ---------------- */
  function cardHtml(p) {
    var cat = D.catById(p.cat) || { title: "—", icon: "tag" };
    return (
      '<article class="df-card">' +
      '<a href="product.html?id=' + p.id + '" class="df-card-media">' + icon(cat.icon) +
      (p.badge ? '<span class="df-badge">' + p.badge + "</span>" : "") + "</a>" +
      '<div class="df-card-body">' +
      '<span class="df-card-cat">' + cat.title + "</span>" +
      '<h3><a href="product.html?id=' + p.id + '">' + p.name + "</a></h3>" +
      '<span class="df-card-vendor">' + icon("star", "df-ic-xs") + p.vendor + "</span>" +
      '<div class="df-card-foot">' +
      '<span class="df-price">' + fanum(p.price) + ' <small>تومان / ' + p.unit + "</small></span>" +
      '<button class="df-btn df-btn-red df-btn-sm" data-df-add="' + p.id + '">+ سبد</button>' +
      "</div></div></article>"
    );
  }
  // Global "add to cart" delegate (data-df-add attribute)
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-df-add]");
    if (b) {
      cartAdd(b.getAttribute("data-df-add"), 1);
      var p = D.byId(b.getAttribute("data-df-add"));
      toast(p ? "«" + p.name + "» به سبد اضافه شد" : "به سبد اضافه شد");
    }
  });

  window.DF = {
    boot: boot, toast: toast, fanum: fanum, icon: icon, cardHtml: cardHtml,
    cart: cart, cartAdd: cartAdd, cartSet: cartSet, cartClear: cartClear,
    cartCount: cartCount, cartTotal: cartTotal,
    user: user, login: login, logout: logout, logoSvg: logoSvg,
  };
})();

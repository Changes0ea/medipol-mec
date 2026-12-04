/* ==========================================================================
   Medipol MEC — Uygulama katmanı (2. Faz)
   · Navigasyon, animasyon, sayaçlar
   · Etkinlik / blog / oyun render + filtre + arama
   · Başvuru → benzersiz QR bilet (qrcode.js)
   · Merkezi başvuru havuzu (web + mobil aynı şema, localStorage)
   · İcra Ekibi / Yönetim Kurulu paneli: kamera + manuel doğrulama, check-in
   ========================================================================== */
(function () {
  "use strict";

  const D = window.MEC_DATA || {};
  const EVENTS = D.EVENTS || [];
  const POSTS = D.POSTS || [];
  const GAMES = D.GAMES || [];
  const SDG = D.SDG || {};
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const POOL_KEY = "mec.pool.v1";
  const TICKETS_KEY = "mec.tickets.v1";
  const PRIVATE_KEY = "mec.private.v1";
  const ROLE_KEY = "mec.role.v1";
  const SCORES_KEY = "mec.games.scores.v1";
  const PAGE = document.body.dataset.page || "home";

  /* ------------------------------------------------------------------ util */
  const esc = (v) =>
    String(v == null ? "" : v).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const norm = (v) => String(v).toLocaleLowerCase("tr-TR").trim();
  const pad = (n) => String(n).padStart(2, "0");
  const MONTHS = ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"];

  const parseDate = (v) => new Date(v);
  const dateLong = (d) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(d);
  const dateShort = (d) => new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric" }).format(d);
  const timeShort = (d) => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

  const readJSON = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  };
  const writeJSON = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  };

  const eventBySlug = (slug) => EVENTS.find((e) => e.slug === slug);
  const isPast = (ev) => ev.status === "past";

  const sdgBadge = (no, withName) => {
    const s = SDG[no];
    if (!s) return "";
    return `<span class="sdg" title="SKA ${s.no}: ${esc(s.name)}"><b style="background:${s.color}">${s.no}</b>${withName ? esc(s.name) : "SKA " + s.no}</span>`;
  };
  const sdgRow = (list, withName) => `<div class="sdg-row">${(list || []).map((n) => sdgBadge(n, withName)).join("")}</div>`;

  /* ----------------------------------------------------------------- icons */
  const SPRITE = `
  <svg xmlns="http://www.w3.org/2000/svg" class="sr-only" aria-hidden="true">
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></symbol>
    <symbol id="i-arrow-up" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></symbol>
    <symbol id="i-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="i-users" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m20 6-11 11-5-5"/></symbol>
    <symbol id="i-lock" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></symbol>
    <symbol id="i-spark" viewBox="0 0 24 24"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/></symbol>
    <symbol id="i-download" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 21h16"/></symbol>
    <symbol id="i-instagram" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/></symbol>
    <symbol id="i-linkedin" viewBox="0 0 24 24"><path d="M6 9v10M6 5v.1M10 19v-6a3 3 0 0 1 6 0v6M10 9v10"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></symbol>
    <symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></symbol>
    <symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
    <symbol id="i-chevron" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol>
    <symbol id="i-ticket" viewBox="0 0 24 24"><path d="M3 9a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4V9Z"/><path d="M14 7v10"/></symbol>
    <symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/></symbol>
    <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 7.7 7.5 9.5 4.3-1.8 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/></symbol>
    <symbol id="i-bolt" viewBox="0 0 24 24"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/></symbol>
    <symbol id="i-send" viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></symbol>
    <symbol id="i-qr" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20v.01M20 20v.01M17 20h.01M20 17h.01"/></symbol>
    <symbol id="i-camera" viewBox="0 0 24 24"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/></symbol>
    <symbol id="i-trophy" viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v5M9 21h6"/></symbol>
    <symbol id="i-copy" viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M4 15V4h11"/></symbol>
    <symbol id="i-print" viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/></symbol>
    <symbol id="i-logout" viewBox="0 0 24 24"><path d="M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/></symbol>
    <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4"/></symbol>
    <symbol id="i-wifi-off" viewBox="0 0 24 24"><path d="M3 8.5a16 16 0 0 1 18 0M6.5 12.5a10 10 0 0 1 11 0M9.5 16.5a4.5 4.5 0 0 1 5 0M12 20h.01M3 3l18 18"/></symbol>
    <symbol id="i-gamepad" viewBox="0 0 24 24"><path d="M7 8h10a5 5 0 0 1 4.6 6.9l-1 2.6a2.8 2.8 0 0 1-4.7 1L14 16h-4l-1.9 2.5a2.8 2.8 0 0 1-4.7-1l-1-2.6A5 5 0 0 1 7 8Z"/><path d="M8.5 11v3M7 12.5h3M16 11.5h.01M18 13.5h.01"/></symbol>
  </svg>`;

  function mountSprite() {
    if ($("#mec-sprite")) return;
    const holder = document.createElement("div");
    holder.id = "mec-sprite";
    holder.innerHTML = SPRITE;
    document.body.prepend(holder.firstElementChild);
  }
  const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  /* ----------------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg) {
    let el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.innerHTML = icon("check") + "<span id='toastText'></span>";
      document.body.appendChild(el);
    }
    const t = $("#toastText", el);
    if (t) t.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 3400);
  }

  /* ------------------------------------------------------------------- nav */
  function initNav() {
    const header = $("#siteHeader");
    const toggle = $("#navToggle");
    const nav = $("#primaryNav");
    const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const close = () => {
      if (!nav || !toggle) return;
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!open));
        nav.classList.toggle("is-open", !open);
      });
      nav.addEventListener("click", (e) => { if (e.target.closest("a")) close(); });
      document.addEventListener("click", (e) => {
        if (!nav.classList.contains("is-open")) return;
        if (!nav.contains(e.target) && !toggle.contains(e.target)) close();
      });
      window.addEventListener("resize", () => { if (window.innerWidth > 900) close(); });
    }
    const file = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    $$(".nav a").forEach((a) => {
      const href = (a.getAttribute("href") || "").split("#")[0].split("?")[0].toLowerCase();
      if (href && href === file && file !== "index.html") a.setAttribute("aria-current", "page");
    });
  }

  /* --------------------------------------------------------------- reveal */
  // Giriş animasyonu CSS ile yapılır (bkz. style.css @keyframes mec-rise).
  // JS tarafında gizleme yoktur; içerik her koşulda görünür kalır.
  function initReveal() { /* animasyon tamamen CSS */ }
  function observeReveals() { /* yeni kartlar da CSS animasyonuyla gelir */ }
  function initCounters() {
    const nodes = $$("[data-count]");
    if (!nodes.length) return;
    const run = (el) => {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      const target = parseInt(el.dataset.count, 10) || 0;
      if (reduceMotion) { el.textContent = String(target); return; }
      const start = performance.now();
      const dur = 1100;
      const step = (now) => {
        const p = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = String(target);
      };
      requestAnimationFrame(step);
    };
    if (!("IntersectionObserver" in window)) { nodes.forEach(run); return; }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { run(en.target); obs.unobserve(en.target); } });
    }, { threshold: 0.6 });
    nodes.forEach((n) => obs.observe(n));
  }

  /* ------------------------------------------------------------------ pool */
  function seedPool() {
    if (localStorage.getItem(POOL_KEY)) return;
    const seed = [
      ["Elif Yalçın", "20240112", "c-level-27", false, "valid", "web"],
      ["Mert Aydın", "20230884", "c-level-27", true, "checked-in", "mobile"],
      ["Zeynep Kara", "20241205", "private-founder-dinner", true, "checked-in", "mobile"],
      ["Kerem Şahin", "20230047", "c-level-27", false, "valid", "web"],
      ["Ada Demir", "20240993", "private-founder-dinner", true, "valid", "web"],
      ["Bora Çetin", "20221300", "c-level-27", false, "checked-in", "mobile"],
      ["Selin Aksoy", "20240671", "c-level-27", false, "valid", "web"],
      ["Ege Ünal", "20231127", "c-level-27", true, "valid", "mobile"],
      ["Nazlı Yıldız", "20240235", "private-founder-dinner", true, "checked-in", "web"],
      ["Can Erdoğan", "20231056", "c-level-27", false, "valid", "web"],
    ];
    const pool = seed.map(([name, studentNo, eventSlug, vip, status, source], i) => {
      const ev = eventBySlug(eventSlug);
      return {
        ticketId: "MEC-DEMO-" + String(1000 + i),
        name, studentNo,
        email: norm(name).replace(/[^a-z]/g, ".") + "@medipol.edu.tr",
        phone: "05** *** **" + pad(10 + i),
        department: "İşletme",
        vip, status, source,
        eventSlug,
        eventTitle: ev ? ev.title : eventSlug,
        checkedInAt: status === "checked-in" ? new Date(Date.now() - i * 3.4e6).toISOString() : null,
        createdAt: new Date(Date.now() - (i + 1) * 7.2e6).toISOString(),
        demo: true,
      };
    });
    writeJSON(POOL_KEY, pool);
  }
  const getPool = () => readJSON(POOL_KEY, []);
  const savePool = (list) => writeJSON(POOL_KEY, list);

  function makeTicketId() {
    const pool = getPool();
    let id;
    do {
      id = "MEC-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    } while (pool.some((p) => p.ticketId === id));
    return id;
  }

  function addTicket(rec) {
    const pool = getPool();
    pool.unshift(rec);
    savePool(pool);
    const mine = readJSON(TICKETS_KEY, []);
    if (!mine.includes(rec.ticketId)) {
      mine.unshift(rec.ticketId);
      writeJSON(TICKETS_KEY, mine);
    }
    return rec;
  }

  /* ------------------------------------------------------------------ QR */
  function renderQR(container, text, size) {
    if (!container) return false;
    container.innerHTML = "";
    if (window.QRCode) {
      try {
        new window.QRCode(container, {
          text,
          width: size || 160,
          height: size || 160,
          colorDark: "#0A192F",
          colorLight: "#FFFFFF",
          correctLevel: window.QRCode.CorrectLevel.M,
        });
        return true;
      } catch (e) { /* aşağıdaki yedeğe düş */ }
    }
    // Yedek: kütüphane yüklenmezse kod metnini göster (taranamaz)
    container.innerHTML = `<span style="font-size:9px;color:#0A192F;text-align:center;word-break:break-all;padding:4px">${esc(text)}</span>`;
    return false;
  }

  /* --------------------------------------------------------------- cards */
  function eventCard(ev, i) {
    const d = parseDate(ev.date);
    const past = isPast(ev);
    const full = ev.seats > 0 && ev.filled >= ev.seats;
    const label = ev.saveTheDate ? "Bekleme listesi" : past ? "Arşivi gör" : full ? "Yedek listesi" : "Başvur";
    const seats = ev.saveTheDate ? "Kontenjan açılmadı" : past ? `${ev.filled} katılımcı` : `${ev.filled}/${ev.seats} kontenjan`;
    return `
      <article class="event-card reveal ${past ? "event-card--past" : ""} ${ev.private ? "event-card--private" : ""}" style="--delay:${i * 60}ms" data-event="${esc(ev.slug)}">
        <a class="event-cover" href="etkinlikler.html?etkinlik=${esc(ev.slug)}" aria-label="${esc(ev.title)}">
          <img src="${esc(ev.cover)}" alt="" loading="lazy" width="800" height="450">
          <span class="event-cover__tags">
            <span class="pill pill--gold">${esc(ev.category)}</span>
            ${ev.private ? `<span class="pill pill--private">${icon("lock")} Private</span>` : ""}
            ${past ? `<span class="pill">Arşiv</span>` : ""}
            ${ev.social ? `<span class="pill pill--src" title="${esc(ev.social.handle)}">${icon(ev.social.platform === "linkedin" ? "linkedin" : "instagram")} ${esc(ev.social.handle)}</span>` : ""}
          </span>
          <span class="event-cover__date"><b>${pad(d.getDate())}</b><span>${MONTHS[d.getMonth()]} ${d.getFullYear()}</span></span>
        </a>
        <div class="event-card__body">
          <h3><a href="etkinlikler.html?etkinlik=${esc(ev.slug)}">${esc(ev.title)}</a></h3>
          <p class="event-card__desc">${esc(ev.description)}</p>
          <ul class="event-meta">
            <li>${icon("clock")}${timeShort(d)} · ${esc(ev.location)}</li>
            <li>${icon("users")}${ev.speakers.length ? esc(ev.speakers.slice(0, 2).map((s) => s.name).join(" · ")) : "Konuşmacı açıklanacak"}</li>
          </ul>
          ${sdgRow(ev.sdg)}
          <div class="event-card__foot">
            <span class="event-card__seats">${esc(seats)}</span>
            <a class="btn ${past ? "btn--ghost" : "btn--primary"} btn--sm" href="etkinlikler.html?etkinlik=${esc(ev.slug)}" data-open-event="${esc(ev.slug)}">
              ${label}${icon("arrow")}
            </a>
          </div>
        </div>
      </article>`;
  }

  function postCard(post, i) {
    const media = post.cover
      ? `<img src="${esc(post.cover)}" alt="" loading="lazy" width="800" height="450">`
      : `<span>${esc(post.category)}</span>`;
    return `
      <article class="post-card reveal" style="--delay:${i * 60}ms">
        <a class="post-card__media ${post.cover ? "" : "post-card__media--type"}" href="blog.html?yazi=${esc(post.slug)}" data-open-post="${esc(post.slug)}" aria-label="${esc(post.title)}">
          ${media}
          <span class="post-card__cat">${esc(post.category)}</span>
        </a>
        <div class="post-card__body">
          <div class="post-card__meta">
            <time datetime="${esc(post.date)}">${dateLong(parseDate(post.date))}</time>
            <i></i><span>${esc(post.read)}</span>
          </div>
          <h3><a href="blog.html?yazi=${esc(post.slug)}" data-open-post="${esc(post.slug)}">${esc(post.title)}</a></h3>
          <p>${esc(post.excerpt)}</p>
          ${sdgRow(post.sdg)}
          <a class="post-card__link" href="blog.html?yazi=${esc(post.slug)}" data-open-post="${esc(post.slug)}">Yazıyı oku ${icon("arrow")}</a>
        </div>
      </article>`;
  }

  function renderHome() {
    const box = $("#homeEvents");
    if (box) {
      const upcoming = EVENTS.filter((e) => !isPast(e));
      const past = EVENTS.filter(isPast).slice(0, Math.max(0, 3 - upcoming.length));
      box.innerHTML = upcoming.concat(past).slice(0, 3).map(eventCard).join("");
    }
    const posts = $("#homePosts");
    if (posts) posts.innerHTML = POSTS.slice(0, 3).map(postCard).join("");
    const games = $("#homeGames");
    if (games) games.innerHTML = GAMES.slice(0, 5).map((g, i) => `
      <a class="game-card" href="oyunlar.html?oyun=${esc(g.id)}">
        <span class="game-card__dot" style="background:${g.color}"></span>
        <span class="game-card__num">${pad(i + 1)}</span>
        <h3>${esc(g.name)}</h3>
        <p>${esc(g.desc)}</p>
        <span class="game-card__tag">${esc(g.genre)} · Offline</span>
      </a>`).join("");
    const marquee = $("#marqueeTrack");
    if (marquee) {
      const items = (D.SPONSORS || []).map((s) => `<span class="marquee__item">${esc(s)}</span>`).join("");
      marquee.innerHTML = `<div class="marquee__group">${items}</div><div class="marquee__group" aria-hidden="true">${items}</div>`;
    }
    const heroQr = $("#heroQr");
    if (heroQr) renderQR(heroQr, "https://medipolmec.com/etkinlikler.html", 54);
    observeReveals();
  }

  /* --------------------------------------------------------- etkinlikler */
  const ARCHIVE_FILTERS = ["Tümü", "Zirve", "Panel", "Sohbet", "Case", "Sosyal Etki", "Kariyer", "Private", "Arşiv"];
  function renderEventsPage() {
    const grid = $("#eventsGrid");
    if (!grid) return;
    const chipsBox = $("#eventFilters");
    if (chipsBox && !chipsBox.children.length) {
      chipsBox.innerHTML = ARCHIVE_FILTERS.map((f, i) => `<button class="chip ${i === 0 ? "is-active" : ""}" type="button" data-filter="${esc(f)}" aria-pressed="${i === 0}">${esc(f)}</button>`).join("");
    }
    let filter = "Tümü";
    let q = "";
    const count = $("#eventCount");

    const draw = () => {
      let items = EVENTS.slice();
      if (filter === "Arşiv") items = items.filter(isPast);
      else if (filter !== "Tümü") items = items.filter((e) => e.category === filter);
      if (q) items = items.filter((e) => norm([e.title, e.description, e.category, e.location, e.speakers.map((s) => s.name).join(" ")].join(" ")).includes(q));
      items.sort((a, b) => {
        if (isPast(a) !== isPast(b)) return isPast(a) ? 1 : -1;
        return isPast(a) ? parseDate(b.date) - parseDate(a.date) : parseDate(a.date) - parseDate(b.date);
      });
      grid.innerHTML = items.length ? items.map(eventCard).join("") : `<div class="empty-state" style="grid-column:1/-1"><b>Sonuç bulunamadı</b><span>Farklı bir kategori seç veya aramayı temizle.</span></div>`;
      if (count) count.textContent = items.length + " etkinlik";
      observeReveals();
    };

    chipsBox && chipsBox.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $$(".chip", chipsBox).forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
      chip.classList.add("is-active");
      chip.setAttribute("aria-pressed", "true");
      filter = chip.dataset.filter;
      draw();
    });
    const search = $("#eventSearch");
    if (search) search.addEventListener("input", () => { q = norm(search.value); draw(); });
    draw();

    const slug = new URLSearchParams(location.search).get("etkinlik");
    if (slug) setTimeout(() => openEvent(slug), 120);
  }

  const ICONS_CHECK = icon("check");

  /* ------------------------------------------------------- event modal */
  function openEvent(slug) {
    const ev = eventBySlug(slug);
    if (!ev) return;
    const modal = $("#eventModal");
    if (!modal) { location.href = "etkinlikler.html"; return; }
    const d = parseDate(ev.date);
    const full = ev.seats > 0 && ev.filled >= ev.seats;
    $("#eventModalTitle").textContent = ev.title;
    $("#eventModalCat").textContent = ev.category + (ev.private ? " · Private" : "");
    $("#eventModalMeta").innerHTML = `
      <span>${icon("calendar")}${dateLong(d)}</span>
      <span>${icon("clock")}${timeShort(d)}${ev.endDate ? " – " + timeShort(parseDate(ev.endDate)) : ""}</span>
      <span>${icon("pin")}${esc(ev.location)}</span>`;
    $("#eventModalBody").innerHTML = `
      <p>${esc(ev.description)}</p>
      ${ev.highlights && ev.highlights.length ? `<h3>Öne çıkanlar</h3><ul>${ev.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      ${ev.speakers.length ? `<h3>Konuşmacılar</h3><ul>${ev.speakers.map((s) => `<li><b>${esc(s.name)}</b> — ${esc(s.title)}</li>`).join("")}</ul>` : ""}
      ${ev.sponsors && ev.sponsors.length ? `<h3>Destekçiler</h3><div class="sdg-row">${ev.sponsors.map((s) => `<span class="pill pill--gold">${esc(s.name)} · ${esc(s.role)}</span>`).join("")}</div>` : ""}
      ${ev.social ? `<h3>Kaynak</h3><a class="post-card__link" href="${esc(ev.social.url)}" target="_blank" rel="noopener noreferrer">${icon(ev.social.platform === "linkedin" ? "linkedin" : "instagram")} ${esc(ev.social.handle)} gönderisini aç ${icon("arrow-up")}</a>` : ""}
      <h3>Sürdürülebilir Kalkınma Amaçları</h3>
      ${sdgRow(ev.sdg, true)}`;
    const applyBtn = $("#eventModalApply");
    if (applyBtn) {
      applyBtn.dataset.apply = ev.slug;
      applyBtn.innerHTML = (ev.saveTheDate ? "Bekleme listesine katıl" : isPast(ev) ? "QR bilet oluştur (demo)" : full ? "Yedek listesine katıl" : "Başvur") + icon("arrow");
    }
    const note = $("#eventModalNote");
    if (note) note.textContent = isPast(ev)
      ? "Bu etkinlik arşivde. Bilet akışını denemek için demo kayıt oluşturabilirsin."
      : ev.saveTheDate
      ? "Kontenjan henüz açılmadı; kaydın bekleme listesine alınır."
      : "Kontenjan dahilinde başvurun onaylanır ve QR biletin oluşturulur.";
    openModal(modal);
  }

  /* --------------------------------------------------------- modal infra */
  const MODAL_HTML = `
  <div class="modal" id="eventModal" role="dialog" aria-modal="true" aria-labelledby="eventModalTitle" hidden>
    <div class="modal__backdrop" data-close-modal></div>
    <div class="modal__dialog">
      <button class="modal__close" type="button" data-close-modal aria-label="Kapat"><svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>
      <span class="eyebrow modal__eyebrow" id="eventModalCat">Etkinlik</span>
      <h2 class="modal__title" id="eventModalTitle">Etkinlik</h2>
      <div class="modal__meta" id="eventModalMeta"></div>
      <div class="modal__body" id="eventModalBody"></div>
      <p class="form-note" id="eventModalNote" style="margin-top:14px"></p>
      <button class="btn btn--primary btn--block" type="button" id="eventModalApply">Başvur</button>
    </div>
  </div>
  <div class="modal" id="applyModal" role="dialog" aria-modal="true" aria-labelledby="applyModalTitle" hidden>
    <div class="modal__backdrop" data-close-modal></div>
    <div class="modal__dialog">
      <button class="modal__close" type="button" data-close-modal aria-label="Kapat"><svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>
      <span class="eyebrow modal__eyebrow">QR bilet oluştur</span>
      <h2 class="modal__title" id="applyModalTitle">Başvuru</h2>
      <div class="modal__meta" id="applyModalMeta"></div>
      <p class="form-note" id="applyModeNote" style="margin-bottom:14px"></p>
      <div id="applyFormWrap">
        <form id="applyForm" novalidate>
          <input type="hidden" id="applyEventSlug" name="event" value="">
          <div class="form-grid">
            <div class="field"><label for="aName">Ad soyad <span>*</span></label><input class="input" id="aName" name="fullName" type="text" autocomplete="name" placeholder="Adın ve soyadın" required><span class="field-error" aria-live="polite"></span></div>
            <div class="field"><label for="aStudent">Öğrenci numarası <span>*</span></label><input class="input" id="aStudent" name="studentNo" type="text" inputmode="numeric" placeholder="2024XXXXX" required data-student><span class="field-error" aria-live="polite"></span></div>
            <div class="field"><label for="aEmail">E-posta <span>*</span></label><input class="input" id="aEmail" name="email" type="email" autocomplete="email" placeholder="ad@medipol.edu.tr" required><span class="field-error" aria-live="polite"></span></div>
            <div class="field"><label for="aPhone">Telefon <span>*</span></label><input class="input" id="aPhone" name="phone" type="tel" autocomplete="tel" placeholder="05XX XXX XX XX" required><span class="field-error" aria-live="polite"></span></div>
            <div class="field field--full"><label for="aDept">Bölüm / sınıf <span>*</span></label><input class="input" id="aDept" name="department" type="text" placeholder="İşletme · 2. sınıf" required><span class="field-error" aria-live="polite"></span></div>
            <div class="field field--full"><label class="check"><input type="checkbox" name="vip"> <span>MEC Private üyesiyim (demo) — VIP olarak işaretlenir.</span></label></div>
            <div class="field field--full"><label class="check"><input type="checkbox" name="kvkk" required> <span>Başvurumun değerlendirilmesi için kişisel verilerimin işlenmesine izin veriyorum. <a href="#">KVKK aydınlatma metnini</a> okudum.</span></label><span class="field-error" aria-live="polite"></span></div>
          </div>
          <button class="btn btn--primary btn--block" type="submit" style="margin-top:16px">Biletimi oluştur<svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg></button>
          <p class="form-note" style="margin-top:10px">Bilet ID merkezi havuza yazılır. Web ve mobil aynı havuzu kullanır.</p>
        </form>
      </div>
      <div class="ticket" id="applySuccess" role="status" aria-live="polite" hidden>
        <div class="ticket__head"><span class="ticket__icon"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg></span><div><h3>Biletin hazır</h3><p class="ticket__event" id="passEvent"></p></div></div>
        <div class="pass">
          <div class="pass__top"><div class="pass__brand">MEDIPOL <span>MEC</span><small>Digital Event Pass</small></div><span class="pass__status" id="passStatus">GEÇERLİ</span></div>
          <div class="pass__body">
            <div class="pass__qr" id="passQr"></div>
            <div class="pass__info"><b id="passName">—</b><span id="passPlace">—</span><span class="pass__code"><svg class="icon" aria-hidden="true"><use href="#i-ticket"></use></svg><span id="passCode">MEC-0000</span></span></div>
          </div>
          <div class="pass__grid"><div><span>Öğrenci No</span><b id="passStudent">—</b></div><div><span>Üyelik</span><b id="passType">—</b></div></div>
          <div class="pass__actions">
            <button class="btn btn--ghost btn--sm" type="button" data-pass-action="copy"><svg class="icon" aria-hidden="true"><use href="#i-copy"></use></svg>Kodu kopyala</button>
            <button class="btn btn--ghost btn--sm" type="button" data-pass-action="print"><svg class="icon" aria-hidden="true"><use href="#i-print"></use></svg>Yazdır</button>
            <a class="btn btn--primary btn--sm" id="passLink" href="bilet.html">Bilet sayfası</a>
          </div>
        </div>
        <p class="ticket-note">Demo bilet. Veriler yalnızca bu tarayıcıdaki merkezi havuzda saklanır.</p>
      </div>
    </div>
  </div>`;

  function ensureModals() {
    const holder = document.createElement("div");
    holder.innerHTML = MODAL_HTML.trim();
    const frag = document.createDocumentFragment();
    while (holder.firstChild) frag.appendChild(holder.firstChild);
    if (!$("#eventModal") || !$("#applyModal")) document.body.appendChild(frag);
  }

  let lastFocus = null;
  function openModal(modal) {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("is-locked");
    setTimeout(() => {
      const target = modal.querySelector("[data-autofocus]") || modal.querySelector(".modal__close");
      if (target) target.focus();
    }, 40);
  }
  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("is-locked");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function initModals() {
    document.addEventListener("click", (e) => {
      const closer = e.target.closest("[data-close-modal]");
      if (closer) { e.preventDefault(); closeModal(closer.closest(".modal")); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $$(".modal:not([hidden])").forEach(closeModal);
        const nav = $("#primaryNav");
        if (nav && nav.classList.contains("is-open")) {
          nav.classList.remove("is-open");
          const t = $("#navToggle");
          if (t) t.setAttribute("aria-expanded", "false");
        }
      }
      if (e.key !== "Tab") return;
      const modal = $(".modal:not([hidden])");
      if (!modal) return;
      const focusables = $$('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])', modal).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener("click", (e) => {
      const openBtn = e.target.closest("[data-open-event]");
      if (openBtn && $("#eventModal")) {
        e.preventDefault();
        openEvent(openBtn.dataset.openEvent);
        return;
      }
      const postBtn = e.target.closest("[data-open-post]");
      if (postBtn && $("#postModal")) {
        e.preventDefault();
        openPost(postBtn.dataset.openPost);
      }
    });
  }

  /* ---------------------------------------------------------- apply flow */
  function fieldWrap(input) { return input.closest(".field"); }
  function setError(input, msg) {
    const f = fieldWrap(input);
    if (f) { f.classList.add("has-error"); const e = $(".field-error", f); if (e) e.textContent = msg; }
    input.setAttribute("aria-invalid", "true");
  }
  function clearError(input) {
    const f = fieldWrap(input);
    if (f) f.classList.remove("has-error");
    input.removeAttribute("aria-invalid");
  }
  function validate(form) {
    let ok = true, first = null;
    $$("input,select,textarea", form).forEach((el) => {
      if (el.type === "hidden" || el.disabled) return;
      let msg = "";
      const val = (el.value || "").trim();
      if (el.required && el.type === "checkbox" && !el.checked) msg = "Devam etmek için bu onayı işaretle.";
      else if (el.required && el.type !== "checkbox" && !val) msg = "Bu alan zorunlu.";
      else if (el.type === "email" && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = "Geçerli bir e-posta gir.";
      else if (el.type === "tel" && val && val.replace(/\D/g, "").length < 10) msg = "Geçerli bir telefon numarası gir.";
      else if (el.dataset.student && val && !/^\d{6,12}$/.test(val.replace(/\s/g, ""))) msg = "Öğrenci numarası 6–12 haneli olmalı.";
      else if (el.dataset.minlength && val.length < Number(el.dataset.minlength)) msg = `En az ${el.dataset.minlength} karakter gir.`;
      if (msg) { setError(el, msg); ok = false; if (!first) first = el; }
      else clearError(el);
    });
    if (first) { first.focus(); toast("Lütfen işaretli alanları kontrol et."); }
    return ok;
  }
  function bindLive(form) {
    $$("input,select,textarea", form).forEach((el) => {
      el.addEventListener("blur", () => {
        // tek alan doğrulaması
        const val = (el.value || "").trim();
        let msg = "";
        if (el.required && el.type === "checkbox" && !el.checked) msg = "Devam etmek için bu onayı işaretle.";
        else if (el.required && el.type !== "checkbox" && !val) msg = "Bu alan zorunlu.";
        else if (el.type === "email" && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = "Geçerli bir e-posta gir.";
        else if (el.dataset.student && val && !/^\d{6,12}$/.test(val.replace(/\s/g, ""))) msg = "Öğrenci numarası 6–12 haneli olmalı.";
        if (msg) setError(el, msg); else clearError(el);
      });
      el.addEventListener("input", () => { if (fieldWrap(el) && fieldWrap(el).classList.contains("has-error")) clearError(el); });
    });
  }

  let activeEvent = null;

  function openApply(slug) {
    const ev = eventBySlug(slug);
    const modal = $("#applyModal");
    if (!modal || !ev) return;
    activeEvent = ev;
    const form = $("#applyForm");
    const wrap = $("#applyFormWrap");
    const pass = $("#applySuccess");
    if (form) {
      form.reset();
      $$(".field", form).forEach((f) => f.classList.remove("has-error"));
      $$("[aria-invalid]", form).forEach((el) => el.removeAttribute("aria-invalid"));
    }
    $("#applyEventSlug").value = ev.slug;
    $("#applyModalTitle").textContent = ev.title;
    $("#applyModalMeta").innerHTML = `
      <span>${icon("calendar")}${dateLong(parseDate(ev.date))}</span>
      <span>${icon("clock")}${timeShort(parseDate(ev.date))}</span>
      <span>${icon("pin")}${esc(ev.location)}</span>`;
    $("#applyModeNote").textContent = ev.private
      ? "MEC Private etkinliği: başvurun VIP kontrolünden geçer."
      : isPast(ev)
      ? "Arşiv etkinliği: demo bilet oluşturulur ve İcra Ekibi panelinde doğrulanabilir."
      : "Başvurun merkezi havuza kaydedilir; QR biletin anında oluşturulur.";
    if (wrap) wrap.hidden = false;
    if (pass) { pass.hidden = true; pass.classList.remove("is-on"); }
    openModal(modal);
  }

  function fillPass(rec) {
    const ev = eventBySlug(rec.eventSlug);
    const wrap = $("#applyFormWrap");
    const pass = $("#applySuccess");
    if (wrap) wrap.hidden = true;
    if (!pass) return;
    pass.hidden = false;
    pass.classList.add("is-on");
    $("#passName").textContent = rec.name;
    $("#passEvent").textContent = ev ? `${ev.title} · ${dateLong(parseDate(ev.date))} · ${timeShort(parseDate(ev.date))}` : rec.eventTitle;
    $("#passPlace").textContent = ev ? ev.location : "—";
    $("#passStudent").textContent = rec.studentNo;
    $("#passType").textContent = rec.vip ? "MEC Private · VIP" : "Standart Üye";
    $("#passCode").textContent = rec.ticketId;
    $("#passStatus").textContent = rec.status === "checked-in" ? "GİRİŞ YAPILDI" : rec.eventSlug === "c-level-27" ? "BEKLEME LİSTESİ" : "GEÇERLİ";
    renderQR($("#passQr"), rec.ticketId, 150);
    const link = $("#passLink");
    if (link) link.href = "bilet.html?bilet=" + encodeURIComponent(rec.ticketId);
  }

  function initApplyForm() {
    const form = $("#applyForm");
    if (!form) return;
    bindLive(form);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate(form)) return;
      const fd = new FormData(form);
      const ev = eventBySlug(fd.get("event"));
      if (!ev) { toast("Etkinlik seçilemedi."); return; }
      const rec = {
        ticketId: makeTicketId(),
        eventSlug: ev.slug,
        eventTitle: ev.title,
        name: String(fd.get("fullName") || "").trim(),
        studentNo: String(fd.get("studentNo") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        department: String(fd.get("department") || "").trim(),
        vip: fd.get("vip") === "on" || ev.private,
        status: "valid",
        source: "web",
        createdAt: new Date().toISOString(),
        checkedInAt: null,
      };
      addTicket(rec);
      fillPass(rec);
      toast("QR biletin oluşturuldu: " + rec.ticketId);
      const url = new URL(location.href);
      url.searchParams.set("bilet", rec.ticketId);
      try { history.replaceState({}, "", url); } catch (err) {}
    });

    $("#applySuccess") && $("#applySuccess").addEventListener("click", (e) => {
      const el = e.target.closest("[data-pass-action]");
      if (!el) return;
      const code = $("#passCode").textContent;
      if (el.dataset.passAction === "copy") {
        navigator.clipboard && navigator.clipboard.writeText(code).then(() => toast("Bilet kodu kopyalandı.")).catch(() => toast("Kopyalanamadı."));
      }
      if (el.dataset.passAction === "print") window.print();
    });
  }

  function initApplyTriggers() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-apply]");
      if (!btn) return;
      if (!$("#applyModal")) { location.href = "etkinlikler.html?etkinlik=" + encodeURIComponent(btn.dataset.apply); return; }
      e.preventDefault();
      closeModal($("#eventModal"));
      openApply(btn.dataset.apply);
    });
  }

  /* ------------------------------------------------------------ blog page */
  const POST_FILTERS = ["Tümü", "Etkinlik", "Panel", "Zirve", "Sosyal Etki", "Sohbet", "Case"];
  function initBlogPage() {
    const grid = $("#postGrid");
    if (!grid) return;
    const chipsBox = $("#postFilters");
    if (chipsBox && !chipsBox.children.length) {
      chipsBox.innerHTML = POST_FILTERS.map((f, i) => `<button class="chip ${i === 0 ? "is-active" : ""}" type="button" data-filter="${esc(f)}" aria-pressed="${i === 0}">${esc(f)}</button>`).join("");
    }
    let filter = "Tümü", q = "";
    const count = $("#postCount");
    const draw = () => {
      let items = POSTS.slice();
      if (filter !== "Tümü") items = items.filter((p) => p.category === filter);
      if (q) items = items.filter((p) => norm([p.title, p.excerpt, p.category, p.body.join(" ")].join(" ")).includes(q));
      grid.innerHTML = items.length ? items.map(postCard).join("") : `<div class="empty-state" style="grid-column:1/-1"><b>Sonuç bulunamadı</b><span>Aramayı temizlemeyi dene.</span></div>`;
      if (count) count.textContent = items.length + " yazı";
      observeReveals();
    };
    chipsBox && chipsBox.addEventListener("click", (e) => {
      const chip = e.target.closest(".chip");
      if (!chip) return;
      $$(".chip", chipsBox).forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
      chip.classList.add("is-active");
      chip.setAttribute("aria-pressed", "true");
      filter = chip.dataset.filter;
      draw();
    });
    const search = $("#postSearch");
    if (search) search.addEventListener("input", () => { q = norm(search.value); draw(); });
    draw();
    const slug = new URLSearchParams(location.search).get("yazi");
    if (slug) setTimeout(() => openPost(slug), 120);
  }

  function openPost(slug) {
    const post = POSTS.find((p) => p.slug === slug);
    const modal = $("#postModal");
    if (!post || !modal) return;
    $("#postModalCat").textContent = post.category;
    $("#postModalTitle").textContent = post.title;
    $("#postModalMeta").innerHTML = `
      <span>${icon("calendar")}${dateLong(parseDate(post.date))}</span>
      <span>${icon("clock")}${esc(post.read)}</span>
      <span>${icon("users")}MEC Journal</span>`;
    $("#postModalBody").innerHTML = `${sdgRow(post.sdg, true)}<p style="margin-top:14px">${esc(post.excerpt)}</p>${post.body.map((p) => `<p>${esc(p)}</p>`).join("")}`;
    openModal(modal);
  }

  /* ---------------------------------------------------------- private page */
  function initPrivatePage() {
    const form = $("#privateForm");
    const perks = $("#privatePerks");
    if (perks) {
      perks.innerHTML = [
        ["clock", "48 saat erken erişim", "Kontenjanlar genel açılıştan önce Private üyelere açılır."],
        ["play", "Kapalı içerik arşivi", "Konuşma kayıtları, vaka çalışmaları ve mentor notları."],
        ["users", "Mentor ofis saatleri", "Her ay 20 dakikalık birebir mentorluk görüşmeleri."],
        ["spark", "Founder Dinner", "12 kişilik kapalı masalarda kurucu ve yatırımcılarla ağ."],
        ["shield", "Dönemlik değerlendirme", "Aktif katılım ve topluluğa katkı üzerinden gözden geçirme."],
        ["globe", "Mezun ve profesyonel ağı", "Sektör bazlı küçük buluşmalar ve staj önceliği."],
      ].map(([ic, t, d]) => `<div class="private-perk">${icon(ic)}<div><b>${t}</b><span class="text-muted small">${d}</span></div></div>`).join("");
    }
    const apps = readJSON(PRIVATE_KEY, []);
    const statusBox = $("#privateStatus");
    if (statusBox) {
      if (apps.length) {
        const a = apps[0];
        statusBox.innerHTML = `<div class="pass"><div class="pass__top"><div class="pass__brand">MEC<span>.</span> PRIVATE<small>Başvuru durumu</small></div><span class="pass__status">${esc(a.status === "approved" ? "ONAYLANDI" : "DEĞERLENDİRİLİYOR")}</span></div><div class="pass__body"><div class="pass__info"><b>${esc(a.name)}</b><span>${esc(a.email)}</span><span class="pass__code">${icon("lock")}${esc(a.code)}</span><p class="small text-muted" style="margin-top:8px">Başvurun 2 iş günü içinde incelenir. Kısa görüşme daveti e-posta ile gelir.</p></div></div></div>`;
      } else {
        statusBox.innerHTML = "";
      }
    }
    if (!form) return;
    bindLive(form);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validate(form)) return;
      const fd = new FormData(form);
      const rec = {
        code: "MECP-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
        name: String(fd.get("fullName") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        studentNo: String(fd.get("studentNo") || "").trim(),
        motivation: String(fd.get("motivation") || "").trim(),
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      writeJSON(PRIVATE_KEY, [rec]);
      $("#privateSuccess").hidden = false;
      $("#privateSuccess").classList.add("is-on");
      $("#privateCode").textContent = rec.code;
      form.hidden = true;
      if (statusBox) statusBox.innerHTML = "";
      toast("Private başvurun alındı: " + rec.code);
    });
  }

  /* ------------------------------------------------------------- bilet page */
  function initTicketPage() {
    const list = $("#myTickets");
    if (!list) return;
    const mine = readJSON(TICKETS_KEY, []);
    const pool = getPool();
    const param = new URLSearchParams(location.search).get("bilet");
    let items = pool.filter((p) => (param ? p.ticketId === param : mine.includes(p.ticketId)));
    if (!items.length && param) items = pool.filter((p) => p.ticketId.toUpperCase() === param.toUpperCase());

    const drawPass = (rec) => {
      const ev = eventBySlug(rec.eventSlug);
      $("#biletStage").innerHTML = `
        <div class="pass reveal is-visible">
          <div class="pass__top">
            <div class="pass__brand">MEDIPOL <span>MEC</span><small>Digital Event Pass</small></div>
            <span class="pass__status">${rec.status === "checked-in" ? "CHECKED-IN" : "GEÇERLİ"}</span>
          </div>
          <div class="pass__body">
            <div class="pass__qr" id="biletQr"></div>
            <div class="pass__info">
              <b>${esc(rec.name)}</b>
              <span>${ev ? esc(ev.title) : esc(rec.eventTitle)}</span>
              <span>${ev ? `${dateLong(parseDate(ev.date))} · ${timeShort(parseDate(ev.date))}` : ""}</span>
              <span class="pass__code">${icon("ticket")}${esc(rec.ticketId)}</span>
            </div>
          </div>
          <div class="pass__grid">
            <div><span>Öğrenci No</span><b>${esc(rec.studentNo)}</b></div>
            <div><span>Üyelik</span><b>${rec.vip ? "MEC Private · VIP" : "Standart Üye"}</b></div>
            <div><span>Yer</span><b>${ev ? esc(ev.location) : "—"}</b></div>
            <div><span>Kaynak</span><b>${rec.source === "mobile" ? "Mobil uygulama" : "Web"}</b></div>
          </div>
          <div class="pass__actions print-hide">
            <button class="btn btn--ghost btn--sm" type="button" id="copyTicket">${icon("copy")}Kodu kopyala</button>
            <button class="btn btn--ghost btn--sm" type="button" id="printTicket">${icon("print")}Yazdır / PDF</button>
            <a class="btn btn--primary btn--sm" href="ekip.html">${icon("shield")}Ekip panelinde doğrula</a>
          </div>
        </div>`;
      renderQR($("#biletQr"), rec.ticketId, 132);
      $("#copyTicket").addEventListener("click", () => {
        navigator.clipboard && navigator.clipboard.writeText(rec.ticketId).then(() => toast("Kod kopyalandı.")).catch(() => toast("Kopyalanamadı."));
      });
      $("#printTicket").addEventListener("click", () => window.print());
    };

    if (!items.length) {
      $("#biletStage").innerHTML = `<div class="empty-state"><b>Bilet bulunamadı</b><span>Bu tarayıcıda kayıtlı bilet yok. Etkinliklerden başvuru yaparak QR bilet oluşturabilirsin.</span><a class="btn btn--primary btn--sm" href="etkinlikler.html" style="margin-top:14px">${icon("arrow")}Etkinliklere git</a></div>`;
    } else {
      drawPass(items[0]);
      list.innerHTML = items.map((r, i) => `
        <button class="participant" type="button" data-ticket="${esc(r.ticketId)}">
          <span class="participant__avatar">${esc(r.name.charAt(0))}</span>
          <span class="participant__main"><b>${esc(r.name)} ${r.vip ? '<span class="mini-badge">VIP</span>' : ""}</b><span>${esc(r.eventTitle)}</span></span>
          <span class="participant__state ${r.status === "checked-in" ? "ok" : ""}">${r.status === "checked-in" ? "Giriş yapıldı" : "Geçerli"}</span>
        </button>`).join("");
      list.addEventListener("click", (e) => {
        const b = e.target.closest("[data-ticket]");
        if (!b) return;
        const rec = items.find((r) => r.ticketId === b.dataset.ticket);
        if (rec) { drawPass(rec); window.scrollTo({ top: 0, behavior: "smooth" }); }
      });
    }
  }

  /* -------------------------------------------------------------- ekip page */
  function initEkipPage() {
    const gate = $("#roleGate");
    if (!gate) return;
    const panel = $("#ekipPanel");
    const roleLabel = $("#roleLabel");
    let role = readJSON(ROLE_KEY, null);
    let stream = null, scanTimer = null, lastCode = "";

    const allowed = () => role === "crew" || role === "board";

    const showPanel = () => {
      gate.hidden = true;
      panel.hidden = false;
      const r = (D.ROLES || []).find((x) => x.id === role);
      roleLabel.textContent = r ? r.name : "Ekip";
      $("#boardOnly").hidden = role !== "board";
      renderStats();
      renderList();
    };

    gate.addEventListener("click", (e) => {
      const opt = e.target.closest("[data-role]");
      if (!opt) return;
      role = opt.dataset.role;
      writeJSON(ROLE_KEY, role);
      if (!allowed()) {
        toast("Bu panel yalnızca İcra Ekibi ve Yönetim Kurulu içindir.");
        return;
      }
      showPanel();
    });

    $("#switchRole") && $("#switchRole").addEventListener("click", () => {
      stopCamera();
      role = null;
      writeJSON(ROLE_KEY, null);
      panel.hidden = true;
      gate.hidden = false;
    });

    function renderStats() {
      const pool = getPool();
      const total = pool.length;
      const inCount = pool.filter((p) => p.status === "checked-in").length;
      const vip = pool.filter((p) => p.vip).length;
      $$("[data-stat]").forEach((el) => {
        if (el.dataset.stat === "total") el.textContent = total;
        if (el.dataset.stat === "in") el.textContent = inCount;
        if (el.dataset.stat === "vip") el.textContent = vip;
        if (el.dataset.stat === "pending") el.textContent = total - inCount;
      });
    }

    function renderList() {
      const box = $("#participantList");
      if (!box) return;
      const q = norm($("#participantSearch") ? $("#participantSearch").value : "");
      let pool = getPool();
      if (q) pool = pool.filter((p) => norm([p.name, p.studentNo, p.ticketId, p.email, p.eventTitle].join(" ")).includes(q));
      box.innerHTML = pool.length ? pool.map((p) => `
        <button class="participant" type="button" data-check="${esc(p.ticketId)}">
          <span class="participant__avatar">${esc(p.name.charAt(0))}</span>
          <span class="participant__main"><b>${esc(p.name)} ${p.vip ? '<span class="mini-badge">VIP</span>' : ""}</b><span>${esc(p.studentNo)} · ${esc(p.eventTitle)}</span></span>
          <span class="participant__state ${p.status === "checked-in" ? "ok" : ""}">${p.status === "checked-in" ? "Giriş" : "Bekliyor"}</span>
        </button>`).join("") : `<div class="empty-state"><b>Kayıt yok</b><span>Arama kriterini değiştir.</span></div>`;
    }

    const resultBox = $("#scanResult");
    function showResult(kind, title, lines) {
      if (!resultBox) return;
      resultBox.className = "scan-result " + (kind === "ok" ? "is-ok" : kind === "warn" ? "is-warn" : "is-error");
      resultBox.innerHTML = `<div class="scan-result__row"><b>${esc(title)}</b></div>${(lines || []).map((l) => `<p>${esc(l)}</p>`).join("")}`;
    }

    function checkIn(code) {
      const clean = String(code || "").trim().toUpperCase();
      if (!clean) { showResult("error", "Kod boş", ["Bilet kodunu gir veya QR okut."]); return; }
      const pool = getPool();
      const rec = pool.find((p) => p.ticketId.toUpperCase() === clean);
      if (!rec) { showResult("error", "Bilet bulunamadı", [clean, "Bu kod merkezi havuzda kayıtlı değil."]); toast("Geçersiz bilet kodu."); return; }
      if (rec.status === "checked-in") {
        showResult("warn", "Zaten giriş yapılmış", [`${rec.name} · ${rec.studentNo}`, `Giriş: ${rec.checkedInAt ? dateLong(new Date(rec.checkedInAt)) + " " + timeShort(new Date(rec.checkedInAt)) : "—"}`, rec.vip ? "MEC Private · VIP" : "Standart Üye"]);
        toast("Bu bilet daha önce kullanıldı.");
        return;
      }
      rec.status = "checked-in";
      rec.checkedInAt = new Date().toISOString();
      rec.checkedInBy = role === "board" ? "Yönetim Kurulu" : "İcra Ekibi";
      savePool(pool);
      showResult("ok", "Giriş onaylandı", [`${rec.name} · ${rec.studentNo}`, rec.vip ? "MEC Private · VIP" : "Standart Üye", `${rec.eventTitle} · ${timeShort(new Date())}`]);
      toast(rec.name + " giriş yaptı.");
      renderStats(); renderList(); updateScores();
      if (navigator.vibrate) navigator.vibrate(60);
    }

    function updateScores() {
      const pool = getPool();
      const inCount = pool.filter((p) => p.status === "checked-in").length;
      const el = $("#checkinRatio");
      if (el) el.textContent = pool.length ? Math.round((inCount / pool.length) * 100) + "%" : "0%";
    }

    $("#manualForm") && $("#manualForm").addEventListener("submit", (e) => {
      e.preventDefault();
      checkIn($("#manualCode").value);
    });

    $("#participantList") && $("#participantList").addEventListener("click", (e) => {
      const b = e.target.closest("[data-check]");
      if (b) checkIn(b.dataset.check);
    });
    $("#participantSearch") && $("#participantSearch").addEventListener("input", renderList);

    $("#demoScan") && $("#demoScan").addEventListener("click", () => {
      const pending = getPool().find((p) => p.status !== "checked-in");
      if (!pending) { showResult("warn", "Bekleyen bilet yok", ["Tüm katılımcılar giriş yapmış."]); return; }
      showResult("warn", "QR okunuyor…", ["Kamera simülasyonu çalışıyor."]);
      setTimeout(() => checkIn(pending.ticketId), 900);
    });

    async function startCamera() {
      const video = $("#scanVideo");
      const idle = $("#scannerIdle");
      if (!video) return;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showResult("error", "Kamera kullanılamıyor", ["Tarayıcı kamerayı desteklemiyor veya sayfa güvenli bağlamda değil (https/localhost gerekir).", "Manuel kod girişini kullanabilirsin."]);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        video.srcObject = stream;
        await video.play();
        if (idle) idle.hidden = true;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        const tick = () => {
          if (!stream) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            if (window.jsQR) {
              const found = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
              if (found && found.data && found.data !== lastCode) {
                lastCode = found.data;
                stopCamera();
                checkIn(found.data);
                return;
              }
            }
          }
          scanTimer = setTimeout(tick, 260);
        };
        tick();
        toast("Kamera açıldı; QR kodu çerçeveye getir.");
      } catch (err) {
        showResult("error", "Kamera izni verilmedi", ["Tarayıcı adres çubuğundan kamera iznini aç.", "Manuel kod girişi her zaman kullanılabilir."]);
      }
    }
    function stopCamera() {
      clearTimeout(scanTimer);
      scanTimer = null;
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      const v = $("#scanVideo");
      if (v) v.srcObject = null;
      const idle = $("#scannerIdle");
      if (idle) idle.hidden = false;
    }
    $("#startCamera") && $("#startCamera").addEventListener("click", startCamera);
    $("#stopCamera") && $("#stopCamera").addEventListener("click", () => { stopCamera(); toast("Kamera kapatıldı."); });

    $("#resetDemo") && $("#resetDemo").addEventListener("click", () => {
      if (!confirm("Demo katılımcı havuzu sıfırlansın mı? Oluşturduğun biletler silinmez.")) return;
      localStorage.removeItem(POOL_KEY);
      seedPool();
      renderStats(); renderList(); updateScores();
      showResult("warn", "Havuz sıfırlandı", ["Demo katılımcılar yeniden yüklendi."]);
    });

    $("#exportCsv") && $("#exportCsv").addEventListener("click", () => {
      const pool = getPool();
      const rows = [["Bilet", "Ad", "Öğrenci No", "E-posta", "Etkinlik", "VIP", "Durum", "Giriş"]];
      pool.forEach((p) => rows.push([p.ticketId, p.name, p.studentNo, p.email, p.eventTitle, p.vip ? "Evet" : "Hayır", p.status, p.checkedInAt || ""]));
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\r\n");
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mec-katilimcilar.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast("Katılımcı listesi indirildi.");
    });

    window.addEventListener("beforeunload", stopCamera);

    if (allowed()) showPanel();
  }

  /* ------------------------------------------------------------- oyun page */
  function initGamesPage() {
    const stage = $("#gameFrame");
    if (!stage) return;
    const menu = $("#gameMenu");
    const title = $("#gameTitle");
    const best = $("#gameBest");
    const scoreList = $("#scoreList");
    const scores = readJSON(SCORES_KEY, {});
    const param = new URLSearchParams(location.search).get("oyun");
    let current = GAMES.some((g) => g.id === param) ? param : GAMES[0].id;

    const sync = () => {
      const game = GAMES.find((g) => g.id === current);
      stage.src = game.file;
      if (title) title.textContent = game.name;
      if (best) best.textContent = scores[current] ? scores[current] + " puan" : "—";
      $$("#gameMenu button").forEach((b) => b.classList.toggle("is-active", b.dataset.game === current));
      if (scoreList) {
        scoreList.innerHTML = GAMES.map((g) => `<li><span>${esc(g.name)}</span><b>${scores[g.id] || 0}</b></li>`).join("");
      }
      const url = new URL(location.href);
      url.searchParams.set("oyun", current);
      try { history.replaceState({}, "", url); } catch (e) {}
    };

    if (menu) {
      menu.innerHTML = GAMES.map((g, i) => `<button type="button" data-game="${esc(g.id)}"><span class="num">${pad(i + 1)}</span>${esc(g.name)}</button>`).join("");
      menu.addEventListener("click", (e) => {
        const b = e.target.closest("[data-game]");
        if (!b) return;
        current = b.dataset.game;
        sync();
      });
    }

    window.addEventListener("message", (e) => {
      const d = e.data;
      if (!d || d.type !== "mec-score" || typeof d.score !== "number") return;
      const id = GAMES.some((g) => g.id === d.id) ? d.id : current;
      if (!scores[id] || d.score > scores[id]) {
        scores[id] = Math.round(d.score);
        writeJSON(SCORES_KEY, scores);
        if (id === current) toast("Yeni yüksek skor: " + scores[id]);
        sync();
      }
    });

    sync();
  }

  /* --------------------------------------------------------------- misc */
  function initNewsletter() {
    $$("[data-newsletter]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = $('input[type="email"]', form);
        if (!input) return;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
          input.setAttribute("aria-invalid", "true");
          input.focus();
          toast("Geçerli bir e-posta gir.");
          return;
        }
        input.removeAttribute("aria-invalid");
        const ok = $(".newsletter__ok", form);
        if (ok) ok.classList.add("is-on");
        form.reset();
        toast("Bültene kaydoldun. Hoş geldin!");
      });
    });
  }

  function setYear() {
    $$("#year").forEach((el) => (el.textContent = String(new Date().getFullYear())));
  }

  /* --------------------------------------------------------------- init */
  function init() {
    mountSprite();
    ensureModals();
    seedPool();
    setYear();
    initNav();
    initReveal();
    initCounters();
    initModals();
    initApplyForm();
    initApplyTriggers();
    renderHome();
    renderEventsPage();
    initBlogPage();
    initPrivatePage();
    initTicketPage();
    initEkipPage();
    initGamesPage();
    initNewsletter();
    observeReveals();

    const ticket = new URLSearchParams(location.search).get("bilet");
    if (ticket && PAGE === "events" && $("#applyModal")) {
      const rec = getPool().find((p) => p.ticketId === ticket);
      if (rec) setTimeout(() => { openApply(rec.eventSlug); fillPass(rec); }, 150);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

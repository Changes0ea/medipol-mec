/* ==========================================================================
   Medipol MEC — Uygulama katmanı
   - Navigasyon, scroll animasyonları, sayaçlar
   - Etkinlik & blog listeleme, filtreleme, arama
   - Başvuru modalı, dijital bilet ve .ics takvim çıktısı
   - MEC Private başvuru formu, bülten ve bildirimler
   Prototip: veriler js/data.js içinde statiktir; API'ye geçişte yalnızca
   render katmanı değişir.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const DATA = window.MEC_DATA || { EVENTS: [], POSTS: [], GAMES: [] };
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MONTHS = ["OCA", "ŞUB", "MAR", "NİS", "MAY", "HAZ", "TEM", "AĞU", "EYL", "EKİ", "KAS", "ARA"];
  const PAGE = document.body.dataset.page || "home";

  const esc = (value) =>
    String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));

  const norm = (value) => String(value).toLocaleLowerCase("tr-TR").trim();
  const parseDate = (value) => new Date(value);
  const isValidDate = (d) => !Number.isNaN(d.getTime());
  const dateLong = (d) =>
    new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" }).format(d);
  const timeShort = (d) =>
    new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  const pad = (n) => String(n).padStart(2, "0");

  function eventState(ev) {
    const start = parseDate(ev.date);
    const end = parseDate(ev.endDate || ev.date);
    const now = Date.now();
    if (isValidDate(end) && now > end.getTime()) return "past";
    if (ev.saveTheDate) return "soon";
    return "upcoming";
  }

  function isPast(ev) { return eventState(ev) === "past"; }

  function sortedEvents() {
    return DATA.EVENTS.slice().sort((a, b) => {
      const diff = parseDate(a.date) - parseDate(b.date);
      return diff;
    });
  }

  function upcomingEvents() {
    return sortedEvents().filter((ev) => !isPast(ev));
  }

  function nextEvent() {
    return upcomingEvents().find((ev) => !ev.saveTheDate) || upcomingEvents()[0] || null;
  }

  function findEvent(slug) {
    return DATA.EVENTS.find((ev) => ev.slug === slug) || null;
  }

  function findPost(slug) {
    return DATA.POSTS.find((post) => post.slug === slug) || null;
  }

  /* ----------------------------------------------------------------------
     Toast
     ---------------------------------------------------------------------- */
  let toastTimer = null;
  function toast(message) {
    const el = $("#toast");
    const text = $("#toastText");
    if (!el || !text) return;
    text.textContent = message;
    el.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove("is-on"), 3600);
  }

  /* ----------------------------------------------------------------------
     Navigasyon
     ---------------------------------------------------------------------- */
  function initNav() {
    const header = $("#siteHeader");
    const toggle = $("#navToggle");
    const nav = $("#primaryNav");

    const onScroll = () => {
      if (!header) return;
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const closeNav = () => {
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
      nav.addEventListener("click", (e) => {
        if (e.target.closest("a")) closeNav();
      });
      document.addEventListener("click", (e) => {
        if (!nav.classList.contains("is-open")) return;
        if (!nav.contains(e.target) && !toggle.contains(e.target)) closeNav();
      });
      window.addEventListener("resize", () => {
        if (window.innerWidth > 900) closeNav();
      });
    }

    const file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (file !== "index.html") {
      $$(".nav a").forEach((link) => {
        const href = (link.getAttribute("href") || "").split("#")[0].split("?")[0].toLowerCase();
        if (href && href === file) link.setAttribute("aria-current", "page");
      });
    }
  }

  /* ----------------------------------------------------------------------
     Reveal & sayaçlar
     ---------------------------------------------------------------------- */
  let revealObserver = null;

  function initReveals() {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      $$(".reveal").forEach((el) => el.classList.add("is-visible"));
      return;
    }
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
    );
    observeReveals();
  }

  function observeReveals() {
    const nodes = $$(".reveal:not(.is-visible)");
    if (!revealObserver) {
      nodes.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    nodes.forEach((el) => revealObserver.observe(el));
  }

  function initCounters() {
    const counters = $$("[data-count]");
    if (!counters.length) return;

    const run = (el) => {
      if (el.dataset.counted) return;
      el.dataset.counted = "1";
      const target = parseInt(el.dataset.count, 10) || 0;
      if (reduceMotion) { el.textContent = String(target); return; }
      const duration = 1100;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = String(Math.round(target * eased));
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = String(target);
      };
      requestAnimationFrame(tick);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          run(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => observer.observe(el));
  }

  /* ----------------------------------------------------------------------
     Etkinlik kartları
     ---------------------------------------------------------------------- */
  function eventCard(ev, index = 0) {
    const start = parseDate(ev.date);
    const end = parseDate(ev.endDate || ev.date);
    const state = eventState(ev);
    const fill = ev.seats ? Math.min(100, Math.round((ev.filled / ev.seats) * 100)) : 0;
    const isFull = ev.seats > 0 && ev.filled >= ev.seats;
    const dateLabel = isValidDate(start)
      ? `<div class="date-chip"><b>${pad(start.getDate())}</b><span>${MONTHS[start.getMonth()]}</span></div>`
      : `<div class="date-chip"><b>--</b><span>---</span></div>`;

    let seatsText;
    if (ev.saveTheDate) seatsText = "Kontenjan açılmadı";
    else if (state === "past") seatsText = "Etkinlik tamamlandı";
    else if (isFull) seatsText = "Kontenjan dolu · yedek";
    else seatsText = `${ev.filled}/${ev.seats} başvuru`;
    const fillPct = ev.saveTheDate ? 0 : fill;

    let cta;
    if (state === "past") {
      cta = `<span class="btn btn--ghost btn--sm btn--disabled" aria-disabled="true">Tamamlandı</span>`;
    } else if (ev.saveTheDate) {
      cta = `<a class="btn btn--ghost btn--sm" href="etkinlikler.html?etkinlik=${esc(ev.slug)}" data-apply="${esc(ev.slug)}">Haberdar ol</a>`;
    } else {
      cta = `<a class="btn btn--primary btn--sm" href="etkinlikler.html?etkinlik=${esc(ev.slug)}" data-apply="${esc(ev.slug)}">Başvur
        <svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg></a>`;
    }

    return `
      <article class="event-card ${state === "past" ? "event-card--past" : ""} ${ev.private ? "event-card--private" : ""} reveal" style="--delay:${index * 70}ms">
        <div class="event-card__top">
          ${dateLabel}
          <div class="event-card__tags">
            <span class="pill">${esc(ev.category)}</span>
            ${ev.private ? `<span class="pill pill--blue"><svg class="icon" aria-hidden="true"><use href="#i-lock"></use></svg> Private</span>` : ""}
          </div>
        </div>
        <h3>${esc(ev.title)}</h3>
        <p class="event-card__desc">${esc(ev.description)}</p>
        <ul class="event-card__meta">
          <li><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg>${timeShort(start)}${isValidDate(end) && state !== "past" ? " – " + timeShort(end) : ""}</li>
          <li><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>${esc(ev.location)} · ${esc(ev.city)}</li>
        </ul>
        <div class="event-card__foot">
          <div class="seats">
            <div class="seats__label"><span>${seatsText}</span><b>${ev.saveTheDate ? "Yakında" : "%" + fillPct}</b></div>
            <div class="seats__bar ${isFull || state === "past" ? "seats__bar--full" : ""}"><i style="--fill:${fillPct}%"></i></div>
          </div>
          ${cta}
        </div>
      </article>`;
  }

  function renderHomeEvents() {
    const grid = $("#homeEvents");
    if (!grid) return;
    const items = upcomingEvents().slice(0, 3);
    grid.innerHTML = items.length
      ? items.map((ev, i) => eventCard(ev, i)).join("")
      : `<div class="empty-state"><b>Yeni takvim hazırlanıyor</b>Kısa süre içinde yeni etkinlikler burada olacak.</div>`;
    observeReveals();
  }

  /* ----------------------------------------------------------------------
     Blog kartları
     ---------------------------------------------------------------------- */
  function postCard(post, index = 0, linkPrefix = "blog.html") {
    const href = `${linkPrefix}?yazi=${esc(post.slug)}`;
    const media = post.image
      ? `<img src="${esc(post.image)}" alt="${esc(post.title)}" loading="lazy" width="800" height="520">`
      : `<span>${esc(post.category)}</span>`;
    return `
      <article class="post-card reveal" style="--delay:${index * 70}ms">
        <a class="post-card__media ${post.image ? "" : "post-card__media--type"}" href="${href}" data-post="${esc(post.slug)}" aria-label="${esc(post.title)}">
          ${media}
          <span class="post-card__cat">${esc(post.category)}</span>
        </a>
        <div class="post-card__body">
          <div class="post-card__meta">
            <time datetime="${esc(post.date)}">${dateLong(parseDate(post.date))}</time>
            <i aria-hidden="true"></i>
            <span>${esc(post.read)} okuma</span>
          </div>
          <h3><a href="${href}" data-post="${esc(post.slug)}">${esc(post.title)}</a></h3>
          <p>${esc(post.excerpt)}</p>
          <a class="post-card__link" href="${href}" data-post="${esc(post.slug)}">Yazıyı oku
            <svg class="icon" aria-hidden="true"><use href="#i-arrow"></use></svg>
          </a>
        </div>
      </article>`;
  }

  function renderHomePosts() {
    const grid = $("#homePosts");
    if (!grid) return;
    grid.innerHTML = DATA.POSTS.slice(0, 3).map((post, i) => postCard(post, i)).join("");
    observeReveals();
  }

  /* ----------------------------------------------------------------------
     Oyunlar
     ---------------------------------------------------------------------- */
  function renderGames() {
    const grid = $("#gamesGrid");
    if (!grid) return;
    grid.innerHTML = DATA.GAMES.map(
      (game, i) => `
      <article class="game-card reveal" style="--delay:${i * 40}ms">
        <span class="game-card__num">${pad(i + 1)}</span>
        <h3>${esc(game.name)}</h3>
        <p>${esc(game.desc)}</p>
        <span class="game-card__tag">${esc(game.genre)} · Offline</span>
      </article>`
    ).join("");
    observeReveals();
  }

  /* ----------------------------------------------------------------------
     Modal altyapısı
     ---------------------------------------------------------------------- */
  let lastFocused = null;

  function openModal(modal) {
    if (!modal) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("is-locked");
    window.setTimeout(() => {
      const target = modal.querySelector("[data-autofocus]") || modal.querySelector(".modal__close");
      if (target) target.focus();
    }, 40);
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("is-locked");
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  function initModalDismiss() {
    document.addEventListener("click", (e) => {
      const closer = e.target.closest("[data-close-modal]");
      if (closer) {
        e.preventDefault();
        const modal = closer.closest(".modal");
        if (modal && modal.id === "applyModal") setUrlParam("etkinlik", null);
        closeModal(modal);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        $$(".modal:not([hidden])").forEach((modal) => {
          if (modal.id === "applyModal") setUrlParam("etkinlik", null);
          if (modal.id === "postModal") setUrlParam("yazi", null);
          closeModal(modal);
        });
        const nav = $("#primaryNav");
        const toggle = $("#navToggle");
        if (nav && nav.classList.contains("is-open")) {
          nav.classList.remove("is-open");
          if (toggle) toggle.setAttribute("aria-expanded", "false");
        }
      }
      if (e.key === "Tab") {
        const modal = $(".modal:not([hidden])");
        if (!modal) return;
        const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
          .filter((el) => !el.disabled && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ----------------------------------------------------------------------
     Form doğrulama
     ---------------------------------------------------------------------- */
  function fieldOf(input) { return input.closest(".field"); }

  function setFieldError(input, message) {
    const field = fieldOf(input);
    if (field) {
      field.classList.add("has-error");
      const err = field.querySelector(".field-error");
      if (err) err.textContent = message;
    }
    input.setAttribute("aria-invalid", "true");
  }

  function clearFieldError(input) {
    const field = fieldOf(input);
    if (field) field.classList.remove("has-error");
    input.removeAttribute("aria-invalid");
  }

  function checkInput(input) {
    const value = input.type === "checkbox" ? "" : input.value.trim();
    if (input.required && input.type === "checkbox" && !input.checked) return "Devam etmek için bu onayı işaretle.";
    if (input.required && input.type !== "checkbox" && !value) return "Bu alan zorunlu.";
    if (input.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Geçerli bir e-posta adresi gir.";
    if (input.type === "tel" && value && value.replace(/\D/g, "").length < 10) return "Geçerli bir telefon numarası gir.";
    if (input.dataset.minlength && value.length < Number(input.dataset.minlength)) {
      return `En az ${input.dataset.minlength} karakter gir.`;
    }
    return "";
  }

  function validateForm(form) {
    let valid = true;
    let firstInvalid = null;
    $$("input, select, textarea", form).forEach((input) => {
      if (input.type === "hidden" || input.disabled) return;
      const message = checkInput(input);
      if (message) {
        setFieldError(input, message);
        valid = false;
        if (!firstInvalid) firstInvalid = input;
      } else {
        clearFieldError(input);
      }
    });
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: false });
      toast("Lütfen işaretli alanları kontrol et.");
    }
    return valid;
  }

  function bindLiveValidation(form) {
    $$("input, select, textarea", form).forEach((input) => {
      input.addEventListener("blur", () => {
        const message = checkInput(input);
        if (message) setFieldError(input, message);
        else clearFieldError(input);
      });
      input.addEventListener("input", () => {
        if (fieldOf(input) && fieldOf(input).classList.contains("has-error")) {
          const message = checkInput(input);
          if (!message) clearFieldError(input);
        }
      });
    });
  }

  function readStore(key) {
    try {
      return JSON.parse(window.localStorage.getItem(key) || "[]");
    } catch (err) {
      return [];
    }
  }

  function saveStore(key, items) {
    try {
      window.localStorage.setItem(key, JSON.stringify(items));
      return true;
    } catch (err) {
      return false;
    }
  }

  function makeCode(prefix) {
    const stamp = Date.now().toString(36).toUpperCase().slice(-4);
    const random = Math.random().toString(36).toUpperCase().slice(2, 5);
    return `${prefix}-${stamp}${random}`;
  }

  /* file:// dahil güvenli URL güncelleme */
  function setUrlParam(key, value) {
    try {
      const url = new URL(window.location.href);
      if (value === null) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
      window.history.replaceState({}, "", url);
    } catch (err) {
      /* Gömülü önizlemelerde history API kapalı olabilir; sessizce geç. */
    }
  }

  /* ----------------------------------------------------------------------
     Başvuru modalı
     ---------------------------------------------------------------------- */
  let currentEvent = null;

  function fillEventSelect(selectedSlug) {
    const select = $("#applyEventSelect");
    if (!select) return;
    const events = upcomingEvents();
    select.innerHTML = events
      .map((ev) => `<option value="${esc(ev.slug)}" ${ev.slug === selectedSlug ? "selected" : ""}>${esc(ev.title)}${ev.saveTheDate ? " · bekleme listesi" : ""}</option>`)
      .join("");
    if (selectedSlug) select.value = selectedSlug;
  }

  function openApply(slug) {
    const modal = $("#applyModal");
    if (!modal) return false;
    currentEvent = findEvent(slug) || nextEvent();

    const title = $("#applyModalTitle");
    const meta = $("#applyModalMeta");
    const form = $("#applyForm");
    const wrap = $("#applyFormWrap");
    const success = $("#applySuccess");

    if (title) title.textContent = currentEvent ? currentEvent.title : "Etkinlik başvurusu";
    if (meta && currentEvent) {
      const d = parseDate(currentEvent.date);
      meta.innerHTML = `
        <span><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>${dateLong(d)}</span>
        <span><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg>${timeShort(d)}</span>
        <span><svg class="icon" aria-hidden="true"><use href="#i-pin"></use></svg>${esc(currentEvent.location)}</span>`;
    }
    if (form) {
      form.reset();
      $$(".field", form).forEach((field) => field.classList.remove("has-error"));
      $$("[aria-invalid]", form).forEach((input) => input.removeAttribute("aria-invalid"));
    }
    fillEventSelect(currentEvent ? currentEvent.slug : "");
    if (wrap) wrap.hidden = false;
    if (success) {
      success.classList.remove("is-on");
      success.hidden = true;
      const successTitle = $("h3", success);
      if (successTitle) successTitle.textContent = "Başvurun alındı.";
    }
    const icsBtn = $("#addCalendar");
    if (icsBtn) icsBtn.hidden = false;
    openModal(modal);
    return true;
  }

  function initApplyForm() {
    const form = $("#applyForm");
    if (!form) return;
    bindLiveValidation(form);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const ev = findEvent(data.event) || currentEvent;
      const code = makeCode("MEC");
      const record = {
        code,
        event: ev ? ev.slug : "",
        eventTitle: ev ? ev.title : "",
        name: data.fullName,
        email: data.email,
        phone: data.phone,
        department: data.department,
        createdAt: new Date().toISOString()
      };
      const saved = saveStore("mec_applications", readStore("mec_applications").concat(record));
      if (!saved) toast("Tarayıcı deposu kapalı; başvurun bu oturum için oluşturuldu.");

      const wrap = $("#applyFormWrap");
      const success = $("#applySuccess");
      const codeEl = $("#ticketCode");
      const eventEl = $("#ticketEvent");
      if (codeEl) codeEl.textContent = code;
      if (eventEl) {
        eventEl.textContent = ev
          ? `${ev.title} · ${dateLong(parseDate(ev.date))} · ${timeShort(parseDate(ev.date))}${ev.saveTheDate ? " · bekleme listesi" : ""}`
          : "Etkinlik bilgisi e-posta ile paylaşılacak.";
      }
      const successTitle = success ? $("h3", success) : null;
      if (successTitle) {
        successTitle.textContent = ev && ev.saveTheDate ? "Bekleme listesine eklendin." : "Başvurun alındı.";
      }
      const calBtn = $("#addCalendar");
      if (calBtn) calBtn.hidden = !!(ev && ev.saveTheDate);
      if (wrap) wrap.hidden = true;
      if (success) {
        success.hidden = false;
        success.classList.add("is-on");
        success.setAttribute("tabindex", "-1");
        success.focus({ preventScroll: true });
      }
      if (ev) currentEvent = ev;
    });

    const icsBtn = $("#addCalendar");
    if (icsBtn) icsBtn.addEventListener("click", downloadIcs);
  }

  function downloadIcs() {
    if (!currentEvent) return;
    const start = parseDate(currentEvent.date);
    const end = parseDate(currentEvent.endDate || currentEvent.date);
    const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Medipol MEC//TR",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${currentEvent.slug}@medipolmec.com`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${currentEvent.title}`,
      `LOCATION:${currentEvent.location}, ${currentEvent.city}`,
      `DESCRIPTION:${currentEvent.description.replace(/\n/g, " ")}`,
      "END:VEVENT",
      "END:VCALENDAR"
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${currentEvent.slug}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast("Takvim daveti indirildi.");
  }

  function initApplyTriggers() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-apply]");
      if (!trigger) return;
      if (!$("#applyModal")) return; // başka sayfada modal yok; bağlantı normal çalışır
      e.preventDefault();
      openApply(trigger.dataset.apply);
      setUrlParam("etkinlik", trigger.dataset.apply);
    });
  }

  /* ----------------------------------------------------------------------
     Etkinlikler sayfası
     ---------------------------------------------------------------------- */
  function initEventsPage() {
    const grid = $("#eventsGrid");
    if (!grid) return;

    const chips = $$("#eventFilters .chip");
    const search = $("#eventSearch");
    const count = $("#eventCount");
    let activeFilter = "Yaklaşan";
    let query = "";

    const render = () => {
      const items = sortedEvents().filter((ev) => {
        const state = eventState(ev);
        if (activeFilter === "Yaklaşan" && state === "past") return false;
        if (activeFilter === "Geçmiş" && state !== "past") return false;
        if (!["Yaklaşan", "Geçmiş", "Tümü"].includes(activeFilter) && ev.category !== activeFilter) return false;
        if (!query) return true;
        return norm([ev.title, ev.description, ev.category, ev.location, ev.city, (ev.speakers || []).join(" ")].join(" "))
          .includes(query);
      });

      const upcoming = items.filter((ev) => eventState(ev) !== "past");
      const past = items.filter((ev) => eventState(ev) === "past").reverse();
      const ordered = upcoming.concat(past);

      grid.innerHTML = ordered.length
        ? ordered.map((ev, i) => eventCard(ev, i)).join("")
        : `<div class="empty-state"><b>Sonuç bulunamadı</b>Farklı bir kategori seçmeyi veya aramayı temizlemeyi dene.</div>`;
      if (count) count.textContent = `${ordered.length} etkinlik`;
      observeReveals();
    };

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
        chip.classList.add("is-active");
        chip.setAttribute("aria-pressed", "true");
        activeFilter = chip.dataset.filter;
        render();
      });
    });

    if (search) {
      search.addEventListener("input", () => {
        query = norm(search.value);
        render();
      });
    }

    render();

    const slug = new URLSearchParams(window.location.search).get("etkinlik");
    if (slug) window.setTimeout(() => openApply(slug), 220);
  }

  /* ----------------------------------------------------------------------
     Blog sayfası
     ---------------------------------------------------------------------- */
  function openPost(slug, pushUrl = true) {
    const modal = $("#postModal");
    const post = findPost(slug);
    if (!modal || !post) return false;

    const cat = $("#postModalCat");
    const title = $("#postModalTitle");
    const meta = $("#postModalMeta");
    const body = $("#postModalBody");
    if (cat) cat.textContent = post.category;
    if (title) title.textContent = post.title;
    if (meta) {
      meta.innerHTML = `
        <span><svg class="icon" aria-hidden="true"><use href="#i-calendar"></use></svg>${dateLong(parseDate(post.date))}</span>
        <span><svg class="icon" aria-hidden="true"><use href="#i-clock"></use></svg>${esc(post.read)} okuma</span>`;
    }
    if (body) body.innerHTML = post.body.map((p) => `<p>${esc(p)}</p>`).join("");
    openModal(modal);

    if (pushUrl) {
      setUrlParam("yazi", post.slug);
    }
    return true;
  }

  function closePost() {
    const modal = $("#postModal");
    if (modal) closeModal(modal);
    setUrlParam("yazi", null);
  }

  function initBlogPage() {
    const grid = $("#postGrid");
    const modal = $("#postModal");

    // Kartlardaki yazı bağlantıları modalı açar.
    if (modal) {
      document.addEventListener("click", (e) => {
        const link = e.target.closest("[data-post]");
        if (!link) return;
        const inModal = link.closest(".modal");
        if (inModal) return;
        e.preventDefault();
        openPost(link.dataset.post);
      });
      const closer = $("#postModalClose");
      if (closer) closer.addEventListener("click", closePost);
      modal.querySelectorAll("[data-close-modal]").forEach((el) => {
        el.addEventListener("click", () => setUrlParam("yazi", null));
      });
    }

    if (!grid) return;

    const chips = $$("#postFilters .chip");
    const search = $("#postSearch");
    const count = $("#postCount");
    let activeFilter = "Tümü";
    let query = "";

    const render = () => {
      const items = DATA.POSTS.filter((post) => {
        if (activeFilter !== "Tümü" && post.category !== activeFilter) return false;
        if (!query) return true;
        return norm([post.title, post.excerpt, post.category, post.body.join(" ")].join(" ")).includes(query);
      });
      grid.innerHTML = items.length
        ? items.map((post, i) => postCard(post, i)).join("")
        : `<div class="empty-state"><b>Sonuç bulunamadı</b>Farklı bir kategori seçmeyi veya aramayı temizlemeyi dene.</div>`;
      if (count) count.textContent = `${items.length} yazı`;
      observeReveals();
    };

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => { c.classList.remove("is-active"); c.setAttribute("aria-pressed", "false"); });
        chip.classList.add("is-active");
        chip.setAttribute("aria-pressed", "true");
        activeFilter = chip.dataset.filter;
        render();
      });
    });

    if (search) {
      search.addEventListener("input", () => {
        query = norm(search.value);
        render();
      });
    }

    render();

    const slug = new URLSearchParams(window.location.search).get("yazi");
    if (slug) window.setTimeout(() => openPost(slug, false), 220);
  }

  /* ----------------------------------------------------------------------
     MEC Private formu
     ---------------------------------------------------------------------- */
  function initPrivateForm() {
    const form = $("#privateForm");
    if (!form) return;
    bindLiveValidation(form);

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateForm(form)) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const code = makeCode("MECP");
      const record = {
        code,
        name: data.fullName,
        email: data.email,
        phone: data.phone,
        department: data.department,
        motivation: data.motivation,
        createdAt: new Date().toISOString()
      };
      saveStore("mec_private_applications", readStore("mec_private_applications").concat(record));

      const success = $("#privateSuccess");
      const codeEl = $("#privateCode");
      if (codeEl) codeEl.textContent = code;
      form.hidden = true;
      if (success) {
        success.hidden = false;
        success.classList.add("is-on");
        success.setAttribute("tabindex", "-1");
        success.focus({ preventScroll: true });
        success.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
      toast("Private başvurun alındı. Değerlendirme 5 iş günü sürer.");
    });
  }

  /* ----------------------------------------------------------------------
     Bülten
     ---------------------------------------------------------------------- */
  function initNewsletter() {
    $$("[data-newsletter]").forEach((form) => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = $('input[type="email"]', form);
        if (!input) return;
        const value = input.value.trim();
        const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        if (!ok) {
          input.setAttribute("aria-invalid", "true");
          input.focus();
          toast("Geçerli bir e-posta adresi gir.");
          return;
        }
        input.removeAttribute("aria-invalid");
        saveStore("mec_newsletter", readStore("mec_newsletter").concat({ email: value, createdAt: new Date().toISOString() }));
        const success = $(".newsletter__ok", form);
        if (success) success.classList.add("is-on");
        form.reset();
        toast("Bültene kaydoldun. Hoş geldin!");
      });
    });
  }

  /* ----------------------------------------------------------------------
     Geri sayım
     ---------------------------------------------------------------------- */
  function initCountdown() {
    const box = $("#countdown");
    if (!box) return;
    const ev = nextEvent();
    if (!ev) {
      box.hidden = true;
      return;
    }
    const title = $("#countdownTitle");
    const dateEl = $("#countdownDate");
    const dEl = $("#cdDays");
    const hEl = $("#cdHours");
    const mEl = $("#cdMins");
    const sEl = $("#cdSecs");
    const target = parseDate(ev.date);
    if (title) title.textContent = ev.title;
    if (dateEl) dateEl.textContent = `${dateLong(target)} · ${timeShort(target)} · ${ev.location}`;

    const tick = () => {
      const diff = target.getTime() - Date.now();
      if (diff <= 0) {
        if (dEl) dEl.textContent = "00";
        if (hEl) hEl.textContent = "00";
        if (mEl) mEl.textContent = "00";
        if (sEl) sEl.textContent = "00";
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      if (dEl) dEl.textContent = pad(days);
      if (hEl) hEl.textContent = pad(hours);
      if (mEl) mEl.textContent = pad(mins);
      if (sEl) sEl.textContent = pad(secs);
    };
    tick();
    window.setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------------------
     Genel
     ---------------------------------------------------------------------- */
  function setYear() {
    const el = $("#year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function init() {
    setYear();
    initNav();
    initReveals();
    initCounters();
    initModalDismiss();
    initApplyForm();
    initApplyTriggers();
    initEventsPage();
    initBlogPage();
    initPrivateForm();
    initNewsletter();
    initCountdown();
    renderHomeEvents();
    renderHomePosts();
    renderGames();
    observeReveals();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

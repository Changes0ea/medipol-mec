/* ==========================================================================
   Medipol MEC — Panel uygulaması
   Tek sayfa, hash router, yetenek (capability) bazlı görünürlük.
   ========================================================================== */
(function () {
  "use strict";

  const API = window.MEC_API;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const state = {
    me: null,
    roles: [],
    capabilities: [],
    route: "",
  };

  const ROLE_LABEL = {
    MEMBER: "Standart Üye",
    VIP: "MEC Private",
    CREW: "İcra Ekibi",
    MANAGER: "Yönetici",
    SUPER_ADMIN: "Süper Admin",
  };

  const STATUS_LABEL = {
    draft: ["Taslak", "pill"],
    pending: ["Onay bekliyor", "pill--amber"],
    published: ["Yayında", "pill--green"],
    archived: ["Arşiv", "pill"],
    rejected: ["Reddedildi", "pill--danger"],
    confirmed: ["Onaylı", "pill--green"],
    checked_in: ["Giriş yaptı", "pill--blue"],
    waitlist: ["Yedek", "pill--amber"],
    cancelled: ["İptal", "pill--danger"],
    processing: ["İşleniyor", "pill--amber"],
    ready: ["Hazır", "pill--blue"],
    failed: ["Hata", "pill--danger"],
    pending: ["Bekliyor", "pill--amber"],
    queued: ["Kuyrukta", "pill"],
    running: ["Çalışıyor", "pill--blue"],
    done: ["Tamam", "pill--green"],
    dead: ["Başarısız", "pill--danger"],
    skipped: ["Atlandı", "pill"],
  };

  /* ------------------------------------------------------------- yardımcı */
  const esc = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmtDate = (v) => {
    if (!v) return "—";
    const d = new Date(v);
    return new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short", year: "numeric" }).format(d);
  };
  const fmtTime = (v) => {
    if (!v) return "—";
    return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(v));
  };
  const fmtDateTime = (v) => (v ? `${fmtDate(v)} · ${fmtTime(v)}` : "—");

  const pill = (status) => {
    const [label, cls] = STATUS_LABEL[status] ?? [status, "pill"];
    return `<span class="pill ${cls}">${esc(label)}</span>`;
  };

  const icon = (name, size = 16) =>
    `<svg class="icon" width="${size}" height="${size}" aria-hidden="true" style="flex:0 0 auto"><use href="#i-${name}"></use></svg>`;

  let toastTimer;
  function toast(message, isError = false) {
    const el = $("#toast");
    $("#toastText").textContent = message;
    el.classList.toggle("is-error", isError);
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 3600);
  }

  function modal({ title, body, actions = "", wide = false }) {
    const host = document.createElement("div");
    host.className = "modal";
    host.innerHTML = `
      <div class="modal__bg" data-close></div>
      <div class="modal__card" role="dialog" aria-modal="true" aria-label="${esc(title)}" style="${wide ? "width:min(820px,100%)" : ""}">
        <div class="modal__head">
          <h2>${esc(title)}</h2>
          <button class="modal__close" type="button" data-close aria-label="Kapat">${icon("close", 14)}</button>
        </div>
        <div class="modal__content">${body}</div>
        ${actions ? `<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">${actions}</div>` : ""}
      </div>`;
    document.body.appendChild(host);

    const close = () => host.remove();
    host.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") close();
      },
      { once: true }
    );
    return { host, close, root: host };
  }

  function loading(target) {
    target.innerHTML = `<div class="card"><div class="card__body" style="display:flex;align-items:center;gap:10px;color:var(--muted)">
      <span class="spinner"></span> Yükleniyor…</div></div>`;
  }

  function errorBox(err) {
    const message = err?.message ?? "Bilinmeyen hata";
    const code = err?.code ? `<span class="code">${esc(err.code)}</span>` : "";
    return `<div class="card"><div class="card__body">
      <h2 style="color:var(--danger);margin-bottom:6px">İşlem başarısız</h2>
      <p style="color:var(--muted);font-size:.8rem">${esc(message)} ${code}</p>
      <p style="color:var(--muted-2);font-size:.72rem;margin-top:10px">
        API adresi: <span class="code">${esc(API.getBase())}</span> · Bağlantıyı ve oturumu kontrol et.
      </p>
    </div></div>`;
  }

  const empty = (title, note) => `<div class="empty"><b>${esc(title)}</b><span>${esc(note)}</span></div>`;

  const has = (cap) => state.capabilities.includes(cap);

  /* ------------------------------------------------------------------ giriş */
  function showLogin() {
    $("#appView").hidden = true;
    $("#loginView").hidden = false;
    $("#apiHint").textContent = API.getBase();
    setTimeout(() => $("#email")?.focus(), 60);
  }

  function showApp() {
    $("#loginView").hidden = true;
    $("#appView").hidden = false;

    const name = state.me?.full_name ?? state.me?.fullName ?? state.me?.email ?? "—";
    const email = state.me?.email ?? "";
    $("#whoName").textContent = name;
    $("#whoEmail").textContent = email;
    $("#whoAvatar").textContent = String(name).charAt(0).toLocaleUpperCase("tr-TR");
    const ROLE_ORDER = ["SUPER_ADMIN", "MANAGER", "CREW", "VIP", "MEMBER"];
    const ordered = [...state.roles].sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b));
    $("#sideRole").textContent = ordered.map((r) => ROLE_LABEL[r] ?? r).join(" · ") || "Üye";

    renderNav();

    // Giriş sonrası ilk sayfa: genel bakış (yetki varsa), yoksa ilk erişilebilir
    const first = NAV.find((n) => has(n.cap));
    const hashId = location.hash.replace(/^#\/?/, "");
    const hashAllowed = hashId && NAV.some((n) => n.id === hashId && has(n.cap));
    if (!hashAllowed && first) {
      history.replaceState(null, "", "#/" + first.id);
    }

    route();
  }

  /* -------------------------------------------------------------- menü */
  const NAV = [
    { id: "dashboard", label: "Genel bakış", icon: "grid", cap: "stats.read_all", title: "Genel bakış" },
    { id: "scan", label: "Bilet doğrulama", icon: "qr", cap: "ticket.scan", title: "Bilet doğrulama" },
    { id: "events", label: "Etkinlikler", icon: "calendar", cap: "event.write", title: "Etkinlik yönetimi" },
    { id: "registrations", label: "Başvurular", icon: "users", cap: "ticket.scan", title: "Başvuru listesi" },
    { id: "posts", label: "Blog", icon: "file", cap: "post.write", title: "Blog yönetimi" },
    { id: "reels", label: "Reels · Drive", icon: "video", cap: "reel.write", title: "Reels & Drive" },
    { id: "users", label: "Kullanıcı & Rol", icon: "shield", cap: "role.assign_member", title: "Kullanıcı ve rol yönetimi" },
    { id: "audit", label: "Denetim kaydı", icon: "activity", cap: "audit.read", title: "Denetim kaydı" },
  ];

  function renderNav() {
    const nav = $("#nav");
    const items = NAV.filter((n) => has(n.cap));

    const groups = [
      { label: "Operasyon", ids: ["dashboard", "scan", "registrations"] },
      { label: "İçerik", ids: ["events", "posts", "reels"] },
      { label: "Yönetim", ids: ["users", "audit"] },
    ];

    let html = "";
    for (const g of groups) {
      const groupItems = items.filter((i) => g.ids.includes(i.id));
      if (!groupItems.length) continue;
      html += `<div class="nav__label">${g.label}</div>`;
      for (const item of groupItems) {
        html += `<a href="#/${item.id}" data-nav="${item.id}">${icon(item.icon)}<span>${esc(item.label)}</span></a>`;
      }
    }
    nav.innerHTML = html || `<div class="nav__label">Yetki yok</div>`;
  }

  /* -------------------------------------------------------------- router */
  function currentRoute() {
    const hash = location.hash.replace(/^#\/?/, "");
    return hash || "dashboard";
  }

  function route() {
    let id = currentRoute();
    const allowed = NAV.filter((n) => has(n.cap));
    const requested = NAV.find((n) => n.id === id);

    // İstenen sayfa yok veya yetki yoksa ilk erişilebilir sayfaya yönlendir
    if (!requested || !has(requested.cap)) {
      const fallback = allowed[0];
      if (fallback) {
        id = fallback.id;
        if (location.hash !== "#/" + id) {
          history.replaceState(null, "", "#/" + id);
        }
      }
    }

    state.route = id;
    const item = NAV.find((n) => n.id === id) ?? NAV[0];

    $("#pageTitle").textContent = item.title;

    $$("[data-nav]").forEach((a) => a.classList.toggle("is-active", a.dataset.nav === id));

    const content = $("#content");
    content.innerHTML = "";

    if (!has(item.cap)) {
      content.innerHTML = `<div class="card"><div class="card__body">
        <h2>Yetki yok</h2>
        <p style="color:var(--muted);margin-top:6px">Bu sayfa için <span class="code">${esc(item.cap)}</span> yetkisi gerekiyor.</p>
      </div></div>`;
      return;
    }

    const views = {
      dashboard: viewDashboard,
      scan: viewScan,
      events: viewEvents,
      registrations: viewRegistrations,
      posts: viewPosts,
      reels: viewReels,
      users: viewUsers,
      audit: viewAudit,
    };
    const fn = views[id];
    if (fn) fn(content).catch((err) => (content.innerHTML = errorBox(err)));
  }

  /* ------------------------------------------------------------ dashboard */
  async function viewDashboard(root) {
    loading(root);
    const { data } = await API.stats.overview();
    const t = data.totals ?? {};

    root.innerHTML = `
      <div class="grid grid--4">
        <div class="stat"><b>${t.total_users ?? 0}</b><span>Aktif kullanıcı</span></div>
        <div class="stat"><b class="is-blue">${t.total_registrations ?? 0}</b><span>Toplam başvuru</span></div>
        <div class="stat"><b class="is-green">${t.total_checkins ?? 0}</b><span>Check-in</span></div>
        <div class="stat"><b class="is-amber">${t.published_reels ?? 0}</b><span>Yayında reels</span></div>
      </div>

      <div class="grid grid--2">
        <section class="card">
          <div class="card__head"><h2>Yaklaşan etkinlikler</h2><a class="btn btn--ghost btn--sm" href="#/events">Tümü</a></div>
          <div class="card__body card__body--flush">
            ${(data.upcoming ?? []).length
              ? `<table class="table"><tbody>${data.upcoming
                  .map(
                    (e) => `<tr>
                      <td><b>${esc(e.title)}</b><br><span style="font-size:.66rem;color:var(--muted-2)">${fmtDateTime(e.starts_at)}</span></td>
                      <td class="num" style="text-align:right">${e.confirmed}/${e.capacity || "∞"}</td>
                    </tr>`
                  )
                  .join("")}</tbody></table>`
              : empty("Yaklaşan etkinlik yok", "Etkinlikler sayfasından yeni kayıt oluştur.")}
          </div>
        </section>

        <section class="card">
          <div class="card__head"><h2>Son başvurular</h2><span class="pill">${(data.recent ?? []).length}</span></div>
          <div class="card__body card__body--flush">
            ${(data.recent ?? []).length
              ? `<div class="rows">${data.recent
                  .map(
                    (r) => `<div class="row">
                      <span class="row__avatar">${esc(String(r.holder_name).charAt(0))}</span>
                      <span class="row__main"><b>${esc(r.holder_name)}</b><span>${esc(r.title)}</span></span>
                      <span class="row__side">${pill(r.status)}</span>
                    </div>`
                  )
                  .join("")}</div>`
              : empty("Başvuru yok", "Web veya mobil formdan gelen kayıtlar burada listelenir.")}
          </div>
        </section>
      </div>

      <section class="card">
        <div class="card__head"><h2>Rol dağılımı</h2></div>
        <div class="card__body">
          <div class="grid grid--4">
            ${(data.roles ?? [])
              .map(
                (r) => `<div class="stat"><b style="font-size:1.3rem">${r.user_count}</b><span>${esc(ROLE_LABEL[r.role] ?? r.role)}</span></div>`
              )
              .join("") || `<p style="color:var(--muted)">Veri yok.</p>`}
          </div>
        </div>
      </section>`;
  }

  /* ----------------------------------------------------------------- scan */
  async function viewScan(root) {
    const { data } = await API.events.list({ scope: "all", limit: 50 });
    const events = data ?? [];

    root.innerHTML = `
      <div class="scanner">
        <section class="card">
          <div class="card__head">
            <h2>QR okuyucu</h2>
            <span class="pill pill--blue">${icon("camera", 11)} Kamera</span>
          </div>
          <div class="card__body">
            <div class="stage" id="stage">
              <video id="video" playsinline muted aria-label="Kamera görüntüsü"></video>
              <div class="frame" id="frame" hidden></div>
              <div class="scanline" id="scanline" hidden></div>
              <div class="stage__idle" id="idle">
                <div>
                  ${icon("camera", 34)}
                  <p>Kamerayı başlat ve QR kodu çerçeveye getir.<br>Kamera yoksa aşağıdan kodu elle gir.</p>
                </div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
              <button class="btn btn--primary btn--sm" id="startBtn" type="button">${icon("camera", 14)} Kamerayı başlat</button>
              <button class="btn btn--ghost btn--sm" id="stopBtn" type="button">Durdur</button>
            </div>

            <form id="manualForm" style="display:flex;gap:8px;margin-top:12px">
              <input class="input" id="manualCode" placeholder="MEC-XXXXXXXX" autocomplete="off" spellcheck="false" aria-label="Bilet kodu" style="flex:1">
              <button class="btn btn--primary btn--sm" type="submit">Doğrula</button>
            </form>
            <p style="font-size:.66rem;color:var(--muted-2);margin-top:10px">
              Kamera erişimi <b>https</b> veya <b>localhost</b> gerektirir. Yetki: <span class="code">ticket.scan</span>
            </p>
          </div>
        </section>

        <section class="card">
          <div class="card__head">
            <h2>Sonuç</h2>
            <span class="pill" id="verifyCount">0 doğrulama</span>
          </div>
          <div class="card__body">
            <div class="result" id="result">
              <div class="result__title">Bekleniyor</div>
              <p style="font-size:.74rem;color:var(--muted-2);margin-top:6px">QR kod okutulduğunda katılımcı bilgisi burada görünür.</p>
            </div>
            <div id="resultActions" style="margin-top:12px"></div>
          </div>
        </section>
      </div>`;

    /* ------------------------------------------------ kamera & doğrulama */
    let stream = null;
    let raf = null;
    let verifying = false;
    let lastCode = "";
    let lastVerifiedAt = 0;
    let verifyCount = 0;

    const video = $("#video", root);
    const idle = $("#idle", root);
    const frame = $("#frame", root);
    const scanline = $("#scanline", root);
    const resultBox = $("#result", root);
    const actions = $("#resultActions", root);
    const countPill = $("#verifyCount", root);

    function showResult(kind, title, lines) {
      resultBox.className = "result " + (kind === "ok" ? "is-ok" : kind === "warn" ? "is-warn" : "is-error");
      resultBox.innerHTML = `
        <div class="result__title">${title}</div>
        ${(lines ?? [])
          .map(([k, v]) => `<div class="result__row"><span>${esc(k)}</span><b>${esc(v)}</b></div>`)
          .join("")}`;
    }

    async function verify(code) {
      const clean = String(code ?? "").trim();
      if (!clean || verifying) return;
      verifying = true;

      showResult("warn", "Sorgulanıyor…", [["Bilet", clean]]);

      try {
        const res = await API.tickets.verify(clean);
        const r = res.data;
        verifyCount += 1;
        countPill.textContent = `${verifyCount} doğrulama`;

        showResult(
          "ok",
          "Giriş onaylandı",
          [
            ["Katılımcı", r.holderName],
            ["Öğrenci no", r.holderStudentNo ?? "—"],
            ["Bölüm", r.holderDepartment ?? "—"],
            ["Üyelik", r.isVip ? "MEC Private · VIP" : "Standart Üye"],
            ["Bilet", r.ticketCode],
          ]
        );

        actions.innerHTML =
          has("ticket.revoke")
            ? `<button class="btn btn--ghost btn--sm" type="button" id="undoBtn">Girişi geri al</button>`
            : "";

        $("#undoBtn")?.addEventListener("click", async () => {
          try {
            await API.tickets.undo(r.id);
            showResult("warn", "Giriş geri alındı", [["Katılımcı", r.holderName]]);
            actions.innerHTML = "";
            toast("Giriş geri alındı.");
          } catch (err) {
            toast(err.message, true);
          }
        });

        try { navigator.vibrate?.(60); } catch { /* tarayıcı kısıtı */ }
      } catch (err) {
        const reg = err.details ?? null;
        const isDup = err.status === 409;
        showResult(
          isDup ? "warn" : "error",
          err.message ?? "Doğrulanamadı",
          reg
            ? [
                ["Katılımcı", reg.holderName],
                ["Öğrenci no", reg.holderStudentNo ?? "—"],
                ["Üyelik", reg.isVip ? "MEC Private · VIP" : "Standart Üye"],
                ["Giriş", reg.checkedInAt ? fmtTime(reg.checkedInAt) : "—"],
              ]
            : [["Bilet", clean]]
        );
        actions.innerHTML = "";
        try { navigator.vibrate?.([40, 60, 40]); } catch { /* tarayıcı kısıtı */ }
      } finally {
        verifying = false;
      }
    }

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        showResult("error", "Kamera kullanılamıyor", [
          ["Sebep", "Tarayıcı kamera API'si yok"],
          ["Çözüm", "Manuel kod girişini kullan"],
        ]);
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        video.srcObject = stream;
        await video.play();
        idle.hidden = true;
        frame.hidden = false;
        scanline.hidden = false;

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        const tick = () => {
          if (!stream) return;
          if (video.readyState === video.HAVE_ENOUGH_DATA && window.jsQR) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const found = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });

            if (found?.data) {
              const now = Date.now();
              // Aynı kodu 3 sn içinde tekrar işleme
              if (found.data !== lastCode || now - lastVerifiedAt > 3000) {
                lastCode = found.data;
                lastVerifiedAt = now;
                verify(found.data);
              }
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        toast("Kamera açıldı; QR kodu çerçeveye getir.");
      } catch {
        showResult("error", "Kamera izni verilmedi", [
          ["Sebep", "Tarayıcı izni veya güvenli bağlam eksik"],
          ["Çözüm", "https/localhost kullan veya manuel giriş yap"],
        ]);
      }
    }

    function stopCamera() {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
      if (video) video.srcObject = null;
      idle.hidden = false;
      frame.hidden = true;
      scanline.hidden = true;
    }

    $("#startBtn", root).addEventListener("click", startCamera);
    $("#stopBtn", root).addEventListener("click", () => {
      stopCamera();
      toast("Kamera kapatıldı.");
    });

    $("#manualForm", root).addEventListener("submit", (e) => {
      e.preventDefault();
      verify($("#manualCode", root).value);
      $("#manualCode", root).value = "";
    });

    // Sayfadan çıkınca kamerayı kapat
    window.addEventListener(
      "hashchange",
      () => stopCamera(),
      { once: true }
    );
  }

  /* ---------------------------------------------------------------- events */
  async function viewEvents(root) {
    loading(root);
    const { data } = await API.events.list({ scope: "all", limit: 100 });
    const events = data ?? [];

    root.innerHTML = `
      <div class="toolbar">
        <div class="chips" id="eventChips">
          <button class="chip is-active" data-status="">Tümü</button>
          <button class="chip" data-status="published">Yayında</button>
          <button class="chip" data-status="pending">Onay bekleyen</button>
          <button class="chip" data-status="draft">Taslak</button>
        </div>
        <div class="grow"></div>
        ${has("event.write") ? `<button class="btn btn--primary btn--sm" id="newEvent" type="button">${icon("plus", 14)} Yeni etkinlik</button>` : ""}
      </div>
      <section class="card">
        <div class="card__body card__body--flush" id="eventTable"></div>
      </section>`;

    const draw = (status) => {
      const list = status ? events.filter((e) => e.status === status) : events;
      $("#eventTable").innerHTML = list.length
        ? `<table class="table">
            <thead><tr><th>Etkinlik</th><th>Tarih</th><th>Kontenjan</th><th>Durum</th><th></th></tr></thead>
            <tbody>${list
              .map(
                (e) => `<tr>
                  <td><b>${esc(e.title)}</b><br><span style="font-size:.64rem;color:var(--muted-2)">${esc(e.category)} · ${esc(e.location_name)}</span></td>
                  <td class="num">${fmtDateTime(e.starts_at)}</td>
                  <td class="num">${e.confirmed_count ?? 0}/${e.capacity || "∞"}</td>
                  <td>${pill(e.status)}</td>
                  <td style="text-align:right;white-space:nowrap">
                    ${has("event.publish") && e.status !== "published" ? `<button class="btn btn--ghost btn--sm" data-publish="${e.id}">Yayınla</button>` : ""}
                    ${has("event.write") ? `<button class="btn btn--ghost btn--sm" data-edit="${e.id}" data-slug="${esc(e.slug)}">Düzenle</button>` : ""}
                    ${has("event.delete") ? `<button class="btn btn--danger btn--sm" data-del="${e.id}">Sil</button>` : ""}
                  </td>
                </tr>`
              )
              .join("")}</tbody></table>`
        : empty("Etkinlik bulunamadı", "Filtreyi değiştir veya yeni etkinlik oluştur.");
    };
    draw("");

    $("#eventChips")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-status]");
      if (!chip) return;
      $$("#eventChips .chip").forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      draw(chip.dataset.status);
    });

    $("#newEvent")?.addEventListener("click", () => openEventForm());
    $("#eventTable")?.addEventListener("click", async (e) => {
      const pub = e.target.closest("[data-publish]");
      if (pub) {
        try {
          await API.events.publish(pub.dataset.publish);
          toast("Etkinlik yayınlandı.");
          viewEvents(root);
        } catch (err) {
          toast(err.message, true);
        }
        return;
      }
      const del = e.target.closest("[data-del]");
      if (del) {
        if (!confirm("Bu etkinlik ve tüm başvuruları silinsin mi?")) return;
        try {
          await API.events.remove(del.dataset.del);
          toast("Etkinlik silindi.");
          viewEvents(root);
        } catch (err) {
          toast(err.message, true);
        }
      }
    });
  }

  function openEventForm() {
    const m = modal({
      title: "Yeni etkinlik",
      wide: true,
      body: `
        <form id="eventForm">
          <div class="form-row">
            <div class="field"><label>Başlık</label><input class="input" name="title" required></div>
            <div class="field"><label>Slug</label><input class="input" name="slug" placeholder="c-level-27" required></div>
          </div>
          <div class="field"><label>Özet</label><input class="input" name="summary"></div>
          <div class="form-row">
            <div class="field"><label>Kategori</label>
              <select class="select" name="category">
                <option>Zirve</option><option>Panel</option><option>Sohbet</option>
                <option>Workshop</option><option>Kariyer</option><option>Case</option><option>Sosyal Etki</option>
              </select>
            </div>
            <div class="field"><label>Kontenjan</label><input class="input" name="capacity" type="number" min="0" value="100"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Başlangıç</label><input class="input" name="startsAt" type="datetime-local" required></div>
            <div class="field"><label>Bitiş</label><input class="input" name="endsAt" type="datetime-local"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Yer</label><input class="input" name="locationName" required></div>
            <div class="field"><label>Şehir</label><input class="input" name="city" value="Beykoz, İstanbul"></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Görünürlük</label>
              <select class="select" name="visibility"><option value="public">Herkese açık</option><option value="private">Private</option></select>
            </div>
            <div class="field"><label>Kapak URL</label><input class="input" name="coverUrl" placeholder="https://…"></div>
          </div>
          <div class="field"><label>Açıklama</label><textarea class="textarea" name="description"></textarea></div>
          <div class="field"><label>SKA (virgülle)</label><input class="input" name="sdgs" placeholder="5, 10, 17"></div>
        </form>`,
      actions: `<button class="btn btn--ghost btn--sm" data-close>Vazgeç</button>
                <button class="btn btn--primary btn--sm" id="saveEvent">Kaydet</button>`,
    });

    $("#saveEvent", m.root).addEventListener("click", async () => {
      const fd = new FormData($("#eventForm", m.root));
      const payload = {
        slug: String(fd.get("slug")).trim(),
        title: String(fd.get("title")).trim(),
        summary: String(fd.get("summary") || "") || undefined,
        description: String(fd.get("description") || "") || undefined,
        category: fd.get("category"),
        capacity: Number(fd.get("capacity") || 0),
        startsAt: new Date(String(fd.get("startsWith") || fd.get("startsAt"))).toISOString(),
        endsAt: fd.get("endsAt") ? new Date(String(fd.get("endsAt"))).toISOString() : undefined,
        locationName: String(fd.get("locationName")).trim(),
        city: String(fd.get("city") || ""),
        visibility: fd.get("visibility"),
        coverUrl: String(fd.get("coverUrl") || "") || undefined,
        sdgs: String(fd.get("sdgs") || "")
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => n >= 1 && n <= 17),
      };
      try {
        await API.events.create(payload);
        m.close();
        toast("Etkinlik oluşturuldu. Onay bekliyor olabilir.");
        route();
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  /* --------------------------------------------------------- registrations */
  async function viewRegistrations(root) {
    loading(root);
    const { data: eventsData } = await API.events.list({ scope: "all", limit: 100 });
    const events = eventsData ?? [];
    const active = events.find((e) => e.status === "published") ?? events[0];

    root.innerHTML = `
      <div class="toolbar">
        <div class="field" style="margin:0;min-width:260px">
          <select class="select" id="eventSelect">
            ${events
              .map(
                (e) => `<option value="${esc(e.id)}" ${active && e.id === active.id ? "selected" : ""}>${esc(e.title)} · ${fmtDate(e.starts_at)}</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="grow"></div>
        <div style="display:flex;gap:8px">
          <input class="input" id="regSearch" placeholder="Ad, numara veya bilet kodu…" style="min-width:220px">
          <button class="btn btn--ghost btn--sm" id="exportCsv" type="button">CSV indir</button>
        </div>
      </div>
      <section class="card"><div class="card__body card__body--flush" id="regTable"></div></section>`;

    let rows = [];

    const draw = (q = "") => {
      const list = q
        ? rows.filter((r) =>
            [r.holder_name, r.holder_student_no, r.ticket_code].join(" ").toLocaleLowerCase("tr").includes(q)
          )
        : rows;

      $("#regTable").innerHTML = list.length
        ? `<table class="table">
            <thead><tr><th>Katılımcı</th><th>Bilet</th><th>Kaynak</th><th>Durum</th><th>Giriş</th><th></th></tr></thead>
            <tbody>${list
              .map(
                (r) => `<tr>
                  <td><b>${esc(r.holder_name)}</b> ${r.is_vip ? `<span class="pill pill--blue">VIP</span>` : ""}
                    <br><span style="font-size:.64rem;color:var(--muted-2)">${esc(r.holder_student_no ?? "—")} · ${esc(r.holder_department ?? "—")}</span></td>
                  <td><span class="code">${esc(r.ticket_code)}</span></td>
                  <td style="color:var(--muted-2);font-size:.7rem">${esc(r.source)}</td>
                  <td>${pill(r.status)}</td>
                  <td style="font-size:.7rem;color:var(--muted-2)">${r.checked_in_at ? fmtTime(r.checked_in_at) : "—"}</td>
                  <td style="text-align:right">${
                    r.status === "checked_in" && has("ticket.revoke")
                      ? `<button class="btn btn--ghost btn--sm" data-undo="${r.id}">Geri al</button>`
                      : ""
                  }</td>
                </tr>`
              )
              .join("")}</tbody></table>`
        : empty("Kayıt yok", "Bu etkinliğe henüz başvuru yapılmamış.");
    };

    const load = async (eventId) => {
      const res = await API.events.registrations(eventId);
      rows = res.data ?? [];
      draw($("#regSearch").value.toLocaleLowerCase("tr"));
    };

    $("#eventSelect").addEventListener("change", (e) => load(e.target.value).catch((err) => toast(err.message, true)));
    $("#regSearch").addEventListener("input", (e) => draw(e.target.value.toLocaleLowerCase("tr")));
    $("#regTable").addEventListener("click", async (e) => {
      const undo = e.target.closest("[data-undo]");
      if (!undo) return;
      try {
        await API.tickets.undo(undo.dataset.undo);
        toast("Giriş geri alındı.");
        load($("#eventSelect").value);
      } catch (err) {
        toast(err.message, true);
      }
    });
    $("#exportCsv").addEventListener("click", () => {
      const header = ["Bilet", "Ad", "Öğrenci No", "Durum", "Giriş"];
      const lines = [header.join(",")].concat(
        rows.map((r) => [r.ticket_code, r.holder_name, r.holder_student_no ?? "", r.status, r.checked_in_at ?? ""].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      );
      const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "mec-katilimcilar.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });

    if (active) await load(active.id);
    else $("#regTable").innerHTML = empty("Etkinlik yok", "Önce etkinlik oluştur.");
  }

  /* ----------------------------------------------------------------- posts */
  async function viewPosts(root) {
    loading(root);
    const { data } = await API.posts.list({ limit: 100 });
    const posts = data ?? [];

    root.innerHTML = `
      <div class="toolbar">
        <span class="pill">${posts.length} yazı</span>
        <div class="grow"></div>
        <button class="btn btn--primary btn--sm" id="newPost" type="button">${icon("plus", 14)} Yeni yazı</button>
      </div>
      <section class="card"><div class="card__body card__body--flush">
        ${posts.length
          ? `<table class="table"><thead><tr><th>Başlık</th><th>Kategori</th><th>Durum</th><th>Tarih</th><th></th></tr></thead>
             <tbody>${posts
               .map(
                 (p) => `<tr>
                   <td><b>${esc(p.title)}</b><br><span style="font-size:.64rem;color:var(--muted-2)">${esc(p.slug)}</span></td>
                   <td style="font-size:.72rem;color:var(--muted-2)">${esc(p.category)}</td>
                   <td>${pill(p.status)}</td>
                   <td class="num">${fmtDate(p.published_at ?? p.created_at)}</td>
                   <td style="text-align:right;white-space:nowrap">
                     ${has("post.publish") && p.status !== "published" ? `<button class="btn btn--ghost btn--sm" data-pub="${p.id}">Yayınla</button>` : ""}
                     ${has("post.delete") ? `<button class="btn btn--danger btn--sm" data-del="${p.id}">Sil</button>` : ""}
                   </td>
                 </tr>`
               )
               .join("")}</tbody></table>`
          : empty("Yazı yok", "İlk blog yazısını ekle.")}
      </div></section>`;

    $("#newPost").addEventListener("click", () => {
      const m = modal({
        title: "Yeni blog yazısı",
        wide: true,
        body: `<form id="postForm">
          <div class="form-row">
            <div class="field"><label>Başlık</label><input class="input" name="title" required></div>
            <div class="field"><label>Slug</label><input class="input" name="slug" placeholder="c-level-26-notlari" required></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Kategori</label><input class="input" name="category" value="Etkinlik"></div>
            <div class="field"><label>Kapak URL</label><input class="input" name="coverUrl" placeholder="https://…"></div>
          </div>
          <div class="field"><label>Özet</label><input class="input" name="excerpt"></div>
          <div class="field"><label>Gövde (her satır bir paragraf)</label><textarea class="textarea" name="body" style="min-height:160px"></textarea></div>
          <div class="form-row">
            <div class="field"><label>SKA</label><input class="input" name="sdgs" placeholder="5, 10, 17"></div>
            <div class="field"><label>Kaynak</label>
              <select class="select" name="source"><option value="editorial">Editöryel</option><option value="instagram">Instagram</option><option value="linkedin">LinkedIn</option></select>
            </div>
          </div>
        </form>`,
        actions: `<button class="btn btn--ghost btn--sm" data-close>Vazgeç</button><button class="btn btn--primary btn--sm" id="savePost">Kaydet</button>`,
      });

      $("#savePost", m.root).addEventListener("click", async () => {
        const fd = new FormData($("#postForm", m.root));
        try {
          await API.posts.create({
            slug: String(fd.get("slug")).trim(),
            title: String(fd.get("title")).trim(),
            excerpt: String(fd.get("excerpt") || "") || undefined,
            body: String(fd.get("body") || "").split(/\n+/).map((s) => s.trim()).filter(Boolean),
            category: String(fd.get("category") || "Etkinlik"),
            coverUrl: String(fd.get("coverUrl") || "") || undefined,
            source: fd.get("source"),
            sdgs: String(fd.get("sdgs") || "").split(",").map((s) => Number(s.trim())).filter((n) => n >= 1 && n <= 17),
          });
          m.close();
          toast("Yazı oluşturuldu.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });

    root.addEventListener("click", async (e) => {
      const pub = e.target.closest("[data-pub]");
      if (pub) {
        try {
          await API.posts.publish(pub.dataset.pub);
          toast("Yazı yayınlandı.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
        return;
      }
      const del = e.target.closest("[data-del]");
      if (del && has("post.delete")) {
        if (!confirm("Yazı silinsin mi?")) return;
        try {
          await API.posts.remove(del.dataset.del);
          toast("Yazı silindi.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
      }
    });
  }

  /* ----------------------------------------------------------------- reels */
  async function viewReels(root) {
    loading(root);
    const canDrive = has("drive.manage");

    const [statusRes, filesRes, reelsRes] = await Promise.all([
      canDrive ? API.drive.status().catch(() => ({ data: null })) : Promise.resolve({ data: null }),
      canDrive ? API.drive.files().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
      API.reels.list({ status: "", limit: 50 }).catch(() => ({ data: [] })),
    ]);

    const s = statusRes.data ?? {};
    const files = filesRes.data ?? [];
    const reels = reelsRes.data ?? [];

    root.innerHTML = `
      ${canDrive ? `<section class="card">
        <div class="card__head">
          <h2>${icon("cloud", 15)} Google Drive</h2>
          <span class="pill ${s.enabled ? "pill--green" : "pill--amber"}">${s.enabled ? "Bağlı" : "Kapalı"}</span>
        </div>
        <div class="card__body">
          <div class="grid grid--3" style="margin-bottom:14px">
            <div class="stat"><b>${(s.folders ?? []).length}</b><span>İzlenen klasör</span></div>
            <div class="stat"><b class="is-blue">${(s.files ?? []).find((f) => f.status === "published")?.count ?? 0}</b><span>İşlenen video</span></div>
            <div class="stat"><b class="is-amber">${(s.jobs ?? []).filter((j) => j.status === "queued" || j.status === "running").reduce((a, b) => a + b.count, 0)}</b><span>Kuyruk</span></div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">
            <input class="input" id="folderId" placeholder="Drive klasör ID'si" style="flex:1;min-width:240px">
            <button class="btn btn--ghost btn--sm" id="addFolder" type="button">Klasör ekle</button>
            <button class="btn btn--primary btn--sm" id="syncDrive" type="button">${icon("refresh", 14)} Şimdi senkronize et</button>
          </div>

          <div class="kv">
            ${(s.folders ?? [])
              .map(
                (f) => `<div><span>${esc(f.folder_label ?? f.folder_id)}</span><b>${f.last_sync_at ? "Son: " + fmtDateTime(f.last_sync_at) : "Henüz senkronize edilmedi"}</b></div>`
              )
              .join("") || `<div><span>Klasör yok</span><b>Drive klasör ID'si ekle</b></div>`}
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card__head"><h2>Drive dosyaları</h2><span class="pill">${files.length}</span></div>
        <div class="card__body card__body--flush">
          ${files.length
            ? `<table class="table"><thead><tr><th>Dosya</th><th>Durum</th><th>Boyut</th><th>Keşif</th><th></th></tr></thead>
               <tbody>${files
                 .map(
                   (f) => `<tr>
                     <td><b>${esc(f.name)}</b><br><span style="font-size:.62rem;color:var(--muted-2)">${esc(f.drive_file_id)}</span></td>
                     <td>${pill(f.status)}</td>
                     <td class="num">${f.size_bytes ? Math.round(Number(f.size_bytes) / 1024 / 1024) + " MB" : "—"}</td>
                     <td class="num">${fmtDate(f.discovered_at)}</td>
                     <td style="text-align:right">${
                       f.status === "failed" ? `<button class="btn btn--ghost btn--sm" data-retry="${esc(f.drive_file_id)}">Yeniden dene</button>` : ""
                     }</td>
                   </tr>`
                 )
                 .join("")}</tbody></table>`
            : empty("Drive dosyası yok", "Klasör ekleyip senkronize et.")}
        </div>
      </section>`
      : `<section class="card"><div class="card__body">
          <p style="font-size:.78rem;color:var(--muted)">
            Drive klasör yönetimi için <span class="code">drive.manage</span> yetkisi gerekir.
            Videolar otomatik olarak işlenir; buradan başlık ve açıklama düzenleyebilirsin.
          </p>
        </div></section>`}

      <section class="card">
        <div class="card__head"><h2>Reels akışı</h2><span class="pill pill--blue">${reels.length}</span></div>
        <div class="card__body card__body--flush">
          ${reels.length
            ? `<table class="table"><thead><tr><th>Başlık</th><th>Durum</th><th>Süre</th><th>Yayın</th><th></th></tr></thead>
               <tbody>${reels
                 .map(
                   (r) => `<tr>
                     <td><b>${esc(r.title ?? "Başlıksız")}</b><br><span style="font-size:.62rem;color:var(--muted-2)">${esc(r.aspect ?? "—")} · ${esc(r.source)}</span></td>
                     <td>${pill(r.status)}</td>
                     <td class="num">${r.duration_ms ? Math.round(r.duration_ms / 1000) + " sn" : "—"}</td>
                     <td class="num">${fmtDate(r.published_at)}</td>
                     <td style="text-align:right;white-space:nowrap">
                       ${has("reel.write") ? `<button class="btn btn--ghost btn--sm" data-edit="${r.id}" data-title="${esc(r.title ?? "")}" data-caption="${esc(r.caption ?? "")}">Düzenle</button>` : ""}
                       ${has("reel.publish") && r.status !== "published" ? `<button class="btn btn--primary btn--sm" data-pub="${r.id}">Yayınla</button>` : ""}
                       ${has("reel.write") && r.status === "published" ? `<button class="btn btn--ghost btn--sm" data-archive="${r.id}">Kaldır</button>` : ""}
                     </td>
                   </tr>`
                 )
                 .join("")}</tbody></table>`
            : empty("Reels yok", "Drive'dan video geldiğinde otomatik oluşur.")}
        </div>
      </section>`;

    if (canDrive) $("#addFolder")?.addEventListener("click", async () => {
      const folderId = $("#folderId").value.trim();
      if (!folderId) return toast("Klasör ID gerekli.", true);
      try {
        await API.drive.watch(folderId, "MEC Reels");
        toast("Klasör izlemeye alındı.");
        route();
      } catch (err) {
        toast(err.message, true);
      }
    });

    if (canDrive) $("#syncDrive")?.addEventListener("click", async () => {
      try {
        const res = await API.drive.sync();
        toast(`Senkron tamam: ${res.data.reduce((a, b) => a + b.queued, 0)} yeni video kuyruğa alındı.`);
        route();
      } catch (err) {
        toast(err.message, true);
      }
    });

    root.addEventListener("click", async (e) => {
      const retry = e.target.closest("[data-retry]");
      if (retry) {
        try {
          await API.drive.retry(retry.dataset.retry);
          toast("Dosya yeniden kuyruğa alındı.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
        return;
      }

      const pub = e.target.closest("[data-pub]");
      if (pub) {
        try {
          await API.reels.publish(pub.dataset.pub);
          toast("Reels yayınlandı.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
        return;
      }

      const arch = e.target.closest("[data-archive]");
      if (arch) {
        try {
          await API.reels.archive(arch.dataset.archive);
          toast("Reels yayından kaldırıldı.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
        return;
      }

      const edit = e.target.closest("[data-edit]");
      if (edit) {
        const m = modal({
          title: "Reels düzenle",
          body: `<div class="field"><label>Başlık</label><input class="input" id="reelTitle" value="${edit.dataset.title}"></div>
                 <div class="field"><label>Açıklama</label><textarea class="textarea" id="reelCaption">${edit.dataset.caption}</textarea></div>`,
          actions: `<button class="btn btn--ghost btn--sm" data-close>Vazgeç</button><button class="btn btn--primary btn--sm" id="saveReel">Kaydet</button>`,
        });
        $("#saveReel", m.root).addEventListener("click", async () => {
          try {
            await API.reels.update(edit.dataset.edit, {
              title: $("#reelTitle", m.root).value.trim(),
              caption: $("#reelCaption", m.root).value.trim(),
            });
            m.close();
            toast("Kaydedildi.");
            route();
          } catch (err) {
            toast(err.message, true);
          }
        });
      }
    });
  }

  /* ----------------------------------------------------------------- users */
  async function viewUsers(root) {
    loading(root);
    const [{ data: users }, { data: catalog }] = await Promise.all([
      API.users.list({}),
      API.users.roleCatalog().catch(() => ({ data: {} })),
    ]);

    const list = users ?? [];
    const assignable = has("role.assign_any")
      ? ["MEMBER", "VIP", "CREW", "MANAGER", "SUPER_ADMIN"]
      : ["MEMBER", "VIP", "CREW"];

    root.innerHTML = `
      <div class="toolbar">
        <input class="input" id="userSearch" placeholder="Ad, e-posta veya öğrenci no…" style="max-width:300px">
        <div class="grow"></div>
        <button class="btn btn--primary btn--sm" id="newUser" type="button">${icon("plus", 14)} Kullanıcı ekle</button>
      </div>

      <section class="card"><div class="card__body card__body--flush" id="userTable">
        ${list.length
          ? `<table class="table"><thead><tr><th>Kullanıcı</th><th>Roller</th><th>Durum</th><th>Son giriş</th><th></th></tr></thead>
             <tbody>${list
               .map(
                 (u) => `<tr data-user="${u.id}">
                   <td><b>${esc(u.full_name)}</b><br><span style="font-size:.64rem;color:var(--muted-2)">${esc(u.email)} · ${esc(u.student_no ?? "—")}</span></td>
                   <td>${(u.roles ?? []).map((r) => `<span class="pill ${r === "SUPER_ADMIN" || r === "MANAGER" ? "pill--blue" : ""}">${esc(ROLE_LABEL[r] ?? r)}</span>`).join(" ") || "—"}</td>
                   <td>${u.status === "active" ? `<span class="pill pill--green">Aktif</span>` : `<span class="pill pill--danger">Askıda</span>`}</td>
                   <td class="num" style="font-size:.7rem">${fmtDate(u.last_login_at)}</td>
                   <td style="text-align:right;white-space:nowrap">
                     <button class="btn btn--ghost btn--sm" data-roles="${u.id}">Roller</button>
                     <button class="btn btn--ghost btn--sm" data-status="${u.id}" data-current="${u.status}">
                       ${u.status === "active" ? "Askıya al" : "Aç"}
                     </button>
                   </td>
                 </tr>`
               )
               .join("")}</tbody></table>`
          : empty("Kullanıcı yok", "Yeni kullanıcı ekle.")}
      </div></section>

      <section class="card">
        <div class="card__head">
          <h2>Rol / yetenek matrisi</h2>
          <button class="btn btn--ghost btn--sm" id="toggleMatrix" type="button">Göster</button>
        </div>
        <div class="card__body" id="matrixBody" hidden>
          <table class="table">
            <thead><tr><th>Yetenek</th>${Object.keys(catalog ?? {}).map((r) => `<th>${esc(ROLE_LABEL[r] ?? r)}</th>`).join("")}</tr></thead>
            <tbody>
              ${[...new Set(Object.values(catalog ?? {}).flat())]
                .sort()
                .map(
                  (cap) => `<tr><td><span class="code">${esc(cap)}</span></td>${Object.entries(catalog ?? {})
                    .map(([, caps]) => `<td style="text-align:center">${caps.includes(cap) ? "✓" : "—"}</td>`)
                    .join("")}</tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>`;

    $("#toggleMatrix").addEventListener("click", () => {
      const body = $("#matrixBody");
      body.hidden = !body.hidden;
      $("#toggleMatrix").textContent = body.hidden ? "Göster" : "Gizle";
    });

    $("#userSearch").addEventListener("input", (e) => {
      const q = e.target.value.toLocaleLowerCase("tr");
      $$("#userTable tbody tr").forEach((tr) => {
        tr.hidden = !tr.textContent.toLocaleLowerCase("tr").includes(q);
      });
    });

    $("#newUser").addEventListener("click", () => {
      const m = modal({
        title: "Kullanıcı ekle",
        body: `<form id="userForm">
          <div class="form-row">
            <div class="field"><label>Ad soyad</label><input class="input" name="fullName" required></div>
            <div class="field"><label>E-posta</label><input class="input" name="email" type="email" required></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Şifre</label><input class="input" name="password" type="password" minlength="8" required></div>
            <div class="field"><label>Öğrenci no</label><input class="input" name="studentNo"></div>
          </div>
          <div class="field"><label>Roller</label>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${assignable
                .map(
                  (r) => `<label class="switch"><input type="checkbox" name="roles" value="${r}" ${r === "MEMBER" ? "checked" : ""}> ${esc(ROLE_LABEL[r] ?? r)}</label>`
                )
                .join("")}
            </div>
          </div>
        </form>`,
        actions: `<button class="btn btn--ghost btn--sm" data-close>Vazgeç</button><button class="btn btn--primary btn--sm" id="saveUser">Oluştur</button>`,
      });

      $("#saveUser", m.root).addEventListener("click", async () => {
        const form = $("#userForm", m.root);
        const fd = new FormData(form);
        const roles = fd.getAll("roles").map(String);
        try {
          await API.users.create({
            fullName: String(fd.get("fullName")).trim(),
            email: String(fd.get("email")).trim(),
            password: String(fd.get("password")),
            studentNo: String(fd.get("studentNo") || "") || undefined,
            roles: roles.length ? roles : ["MEMBER"],
          });
          m.close();
          toast("Kullanıcı oluşturuldu.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });

    root.addEventListener("click", async (e) => {
      const rolesBtn = e.target.closest("[data-roles]");
      if (rolesBtn) {
        const userId = rolesBtn.dataset.roles;
        const user = list.find((u) => u.id === userId);
        const current = new Set(user?.roles ?? []);
        const m = modal({
          title: `Roller — ${user?.full_name ?? ""}`,
          body: `<p style="font-size:.76rem;color:var(--muted);margin-bottom:12px">
                   Değişiklik anında uygulanır ve denetim kaydına yazılır.</p>
                 <div style="display:grid;gap:8px">
                   ${assignable
                     .map(
                       (r) => `<label class="switch"><input type="checkbox" value="${r}" ${current.has(r) ? "checked" : ""} ${r === "SUPER_ADMIN" && !has("role.assign_any") ? "disabled" : ""}> ${esc(ROLE_LABEL[r] ?? r)}</label>`
                     )
                     .join("")}
                 </div>`,
          actions: `<button class="btn btn--ghost btn--sm" data-close>Kapat</button><button class="btn btn--primary btn--sm" id="saveRoles">Kaydet</button>`,
        });
        $("#saveRoles", m.root).addEventListener("click", async () => {
          const checked = $$('input[type="checkbox"]:checked', m.root).map((i) => i.value);
          try {
            if (checked.length) await API.users.assignRoles(userId, checked);
            const removed = [...current].filter((r) => !checked.includes(r));
            for (const role of removed) await API.users.removeRole(userId, role);
            m.close();
            toast("Roller güncellendi.");
            route();
          } catch (err) {
            toast(err.message, true);
          }
        });
        return;
      }

      const statusBtn = e.target.closest("[data-status]");
      if (statusBtn) {
        const next = statusBtn.dataset.current === "active" ? "suspended" : "active";
        try {
          await API.users.setStatus(statusBtn.dataset.status, next);
          toast(next === "active" ? "Hesap açıldı." : "Hesap askıya alındı.");
          route();
        } catch (err) {
          toast(err.message, true);
        }
      }
    });
  }

  /* ----------------------------------------------------------------- audit */
  async function viewAudit(root) {
    loading(root);
    const { data } = await API.stats.audit(80);
    const rows = data ?? [];

    root.innerHTML = `
      <div class="toolbar">
        <span class="pill">${rows.length} kayıt</span>
        <div class="grow"></div>
        <button class="btn btn--ghost btn--sm" id="reloadAudit" type="button">${icon("refresh", 14)} Yenile</button>
      </div>
      <section class="card"><div class="card__body card__body--flush">
        ${rows.length
          ? `<table class="table"><thead><tr><th>Zaman</th><th>İşlem</th><th>Varlık</th><th>Aktör</th><th>Detay</th></tr></thead>
             <tbody>${rows
               .map(
                 (a) => `<tr>
                   <td class="num" style="font-size:.7rem">${fmtDateTime(a.created_at)}</td>
                   <td><span class="code">${esc(a.action)}</span></td>
                   <td style="font-size:.72rem">${esc(a.entity)}${a.entity_id ? ` · <span style="color:var(--muted-2)">${esc(String(a.entity_id).slice(0, 8))}</span>` : ""}</td>
                   <td style="font-size:.72rem">${esc(a.actor_name ?? "sistem")}</td>
                   <td style="font-size:.66rem;color:var(--muted-2);max-width:280px;overflow:hidden;text-overflow:ellipsis">${esc(JSON.stringify(a.meta ?? {}))}</td>
                 </tr>`
               )
               .join("")}</tbody></table>`
          : empty("Kayıt yok", "Kritik işlemler burada listelenir.")}
      </div></section>`;

    $("#reloadAudit").addEventListener("click", () => route());
  }

  /* --------------------------------------------------------------- login */
  function bindLogin() {
    $("#loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = $("#loginBtn");
      const errEl = $("#loginError");
      errEl.textContent = "";
      btn.disabled = true;
      btn.textContent = "Giriş yapılıyor…";
      try {
        const payload = await API.login($("#email").value.trim(), $("#password").value);
        state.me = payload.user;
        state.roles = payload.roles ?? [];
        state.capabilities = payload.capabilities ?? [];
        showApp();
      } catch (err) {
        errEl.textContent = err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = "Giriş yap";
      }
    });

    $("#changeApi").addEventListener("click", () => {
      const next = prompt("API adresi (örn. https://api.medipolmec.com)", API.getBase());
      if (!next) return;
      API.setBase(next.trim());
      $("#apiHint").textContent = API.getBase();
      toast("API adresi güncellendi.");
    });
  }

  function bindShell() {
    $("#logoutBtn").addEventListener("click", () => {
      API.logout();
      state.me = null;
      state.roles = [];
      state.capabilities = [];
      showLogin();
    });
    $("#refreshBtn").addEventListener("click", () => route());
    $("#menuBtn").addEventListener("click", () => $("#side").classList.toggle("is-open"));
    $("#side").addEventListener("click", (e) => {
      if (e.target.closest("[data-nav]")) $("#side").classList.remove("is-open");
    });
    window.addEventListener("hashchange", () => route());
  }

  /* ----------------------------------------------------------------- boot */
  async function boot() {
    bindLogin();
    bindShell();

    if (!API.getToken()) {
      showLogin();
      return;
    }

    try {
      const payload = await API.me();
      state.me = payload.user;
      state.roles = payload.roles ?? [];
      state.capabilities = payload.capabilities ?? [];
      showApp();
    } catch {
      API.logout();
      showLogin();
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();

/* ==========================================================================
   Medipol MEC — API istemcisi
   Tüm modüller (panel, web, mobil) aynı sözleşmeyi kullanır:
     { data, meta? }  /  { error: { code, message, details? } }
   ========================================================================== */
window.MEC_API = (function () {
  "use strict";

  const KEY_BASE = "mec.panel.api";
  const KEY_TOKEN = "mec.panel.token";

  function defaultBase() {
    // Panel API ile aynı origin'de yayınlanıyorsa (ör. /admin + /api) göreli yol.
    // Aksi halde geliştirme varsayılanı.
    const host = location.hostname || "localhost";
    return `http://${host}:4000`;
  }

  let base = localStorage.getItem(KEY_BASE) || defaultBase();
  let token = localStorage.getItem(KEY_TOKEN) || "";

  function setBase(value) {
    base = value.replace(/\/$/, "");
    localStorage.setItem(KEY_BASE, base);
  }
  function getBase() {
    return base;
  }
  function setToken(value) {
    token = value || "";
    if (token) localStorage.setItem(KEY_TOKEN, token);
    else localStorage.removeItem(KEY_TOKEN);
  }
  function getToken() {
    return token;
  }

  class ApiError extends Error {
    constructor(status, code, message, details) {
      super(message || code);
      this.status = status;
      this.code = code;
      this.details = details;
    }
  }

  async function request(path, options = {}) {
    const { method = "GET", body, auth = true, headers = {} } = options;

    const res = await fetch(base + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(auth && token ? { Authorization: "Bearer " + token } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (res.status === 204) return null;

    let payload = null;
    const text = await res.text();
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = { raw: text };
    }

    if (!res.ok) {
      const err = payload?.error ?? {};
      if (res.status === 401) setToken("");
      throw new ApiError(
        res.status,
        err.code ?? "HTTP_" + res.status,
        err.message ?? payload?.message ?? "İstek başarısız.",
        err.details ?? payload?.data ?? undefined
      );
    }

    return payload;
  }

  async function health() {
    return request("/api/health", { auth: false });
  }

  async function login(email, password) {
    const payload = await request("/api/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    });
    setToken(payload.token);
    return payload;
  }

  async function me() {
    const payload = await request("/api/auth/me");
    return payload;
  }

  function logout() {
    setToken("");
  }

  /* --------------------------------------------------------------- events */
  const events = {
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
      );
      return request("/api/events" + (qs.toString() ? "?" + qs : ""));
    },
    get: (slug) => request("/api/events/" + encodeURIComponent(slug)),
    create: (body) => request("/api/events", { method: "POST", body }),
    update: (id, body) => request("/api/events/" + id, { method: "PATCH", body }),
    publish: (id) => request("/api/events/" + id + "/publish", { method: "POST" }),
    remove: (id) => request("/api/events/" + id, { method: "DELETE" }),
    registrations: (id, q) =>
      request("/api/events/" + id + "/registrations" + (q ? "?q=" + encodeURIComponent(q) : "")),
    stats: (id) => request("/api/events/" + id + "/stats"),
  };

  /* -------------------------------------------------------------- tickets */
  const tickets = {
    verify: (code, note) => request("/api/tickets/verify", { method: "POST", body: { code, note } }),
    undo: (id) => request("/api/tickets/" + id + "/undo", { method: "POST" }),
    get: (code) => request("/api/tickets/" + encodeURIComponent(code)),
    mine: () => request("/api/tickets/me/list"),
  };

  /* ---------------------------------------------------------------- posts */
  const posts = {
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
      );
      return request("/api/posts" + (qs.toString() ? "?" + qs : ""));
    },
    create: (body) => request("/api/posts", { method: "POST", body }),
    publish: (id) => request("/api/posts/" + id + "/publish", { method: "POST" }),
    reject: (id) => request("/api/posts/" + id + "/reject", { method: "POST" }),
    remove: (id) => request("/api/posts/" + id, { method: "DELETE" }),
  };

  /* ---------------------------------------------------------------- reels */
  const reels = {
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
      );
      return request("/api/reels" + (qs.toString() ? "?" + qs : ""));
    },
    create: (body) => request("/api/reels", { method: "POST", body }),
    update: (id, body) => request("/api/reels/" + id, { method: "PATCH", body }),
    publish: (id) => request("/api/reels/" + id + "/publish", { method: "POST" }),
    archive: (id) => request("/api/reels/" + id + "/archive", { method: "POST" }),
    remove: (id) => request("/api/reels/" + id, { method: "DELETE" }),
  };

  /* ---------------------------------------------------------------- users */
  const users = {
    list: (params = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
      );
      return request("/api/users" + (qs.toString() ? "?" + qs : ""));
    },
    create: (body) => request("/api/users", { method: "POST", body }),
    assignRoles: (id, roles, expiresAt) =>
      request("/api/users/" + id + "/roles", { method: "POST", body: { roles, expiresAt } }),
    removeRole: (id, role) =>
      request("/api/users/" + id + "/roles/" + encodeURIComponent(role), { method: "DELETE" }),
    setStatus: (id, status) =>
      request("/api/users/" + id + "/status", { method: "PATCH", body: { status } }),
    roleCatalog: () => request("/api/users/roles/catalog"),
  };

  /* ---------------------------------------------------------------- drive */
  const drive = {
    status: () => request("/api/drive/status"),
    watch: (folderId, folderLabel, registerWebhook = true) =>
      request("/api/drive/watch", { method: "POST", body: { folderId, folderLabel, registerWebhook } }),
    unwatch: (folderId) => request("/api/drive/watch/" + encodeURIComponent(folderId), { method: "DELETE" }),
    sync: (folderId) => request("/api/drive/sync", { method: "POST", body: { folderId } }),
    files: (status) => request("/api/drive/files" + (status ? "?status=" + status : "")),
    retry: (id) => request("/api/drive/files/" + encodeURIComponent(id) + "/retry", { method: "POST" }),
  };

  /* ---------------------------------------------------------------- stats */
  const stats = {
    overview: () => request("/api/stats/overview"),
    checkins: (days = 14) => request("/api/stats/checkins?days=" + days),
    audit: (limit = 60) => request("/api/stats/audit?limit=" + limit),
  };

  return {
    ApiError,
    setBase,
    getBase,
    setToken,
    getToken,
    health,
    login,
    me,
    logout,
    events,
    tickets,
    posts,
    reels,
    users,
    drive,
    stats,
  };
})();

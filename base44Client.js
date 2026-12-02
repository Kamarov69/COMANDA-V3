// Camada de dados do app. Dois modos, mesma API para as telas:
//  - "local":    tudo salvo neste aparelho (localStorage)
//  - "servidor": dados no computador central (servidor/servidor.cjs), em tempo real
import { uid } from "./utils.js";
import { getAdminPin } from "./admin.js";

const CFG_KEY = "comandas-app:server";
const DB_KEY = "comandas-app:v1";
const ADMIN_KEY = "comandas-app:admin";

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

// ---------- configuração ----------
export const getServerConfig = () => {
  try { return JSON.parse(localStorage.getItem(CFG_KEY)) ?? null; } catch { return null; }
};
export const setServerConfig = (cfg) =>
  cfg ? localStorage.setItem(CFG_KEY, JSON.stringify(cfg)) : localStorage.removeItem(CFG_KEY);

export const normalizeUrl = (u) => {
  let s = (u || "").trim().replace(/\/+$/, "");
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = "http://" + s;
  return s;
};

// ---------- modo local ----------
function localBackend() {
  const read = () => { try { return JSON.parse(localStorage.getItem(DB_KEY)) ?? {}; } catch { return {}; } };
  const write = (db) => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      throw new ApiError("Armazenamento do aparelho cheio. Use fotos menores, remova fotos ou conecte ao computador central.", 507);
    }
  };

  const entity = (name) => ({
    async list({ sort = "-created_date", limit = 100 } = {}) {
      const rows = [...(read()[name] ?? [])];
      const desc = sort.startsWith("-");
      const f = sort.replace(/^-/, "");
      rows.sort((a, b) => ((a[f] ?? "") > (b[f] ?? "") ? 1 : (a[f] ?? "") < (b[f] ?? "") ? -1 : 0) * (desc ? -1 : 1));
      return { items: rows.slice(0, limit) };
    },
    async get(id) { return (read()[name] ?? []).find((r) => r.id === id) ?? null; },
    async create(data) {
      const db = read();
      const now = new Date().toISOString();
      const row = { ...data, id: uid(), created_date: now, updated_date: now };
      db[name] = [...(db[name] ?? []), row];
      write(db);
      return row;
    },
    async update(id, patch) {
      const db = read();
      let out = null;
      db[name] = (db[name] ?? []).map((r) => (r.id === id ? (out = { ...r, ...patch, updated_date: new Date().toISOString() }) : r));
      write(db);
      return out;
    },
    async delete(id) {
      const db = read();
      db[name] = (db[name] ?? []).filter((r) => r.id !== id);
      write(db);
    },
  });

  const Comanda = entity("Comanda");
  const openComanda = async (id) => {
    const c = await Comanda.get(id);
    if (!c) throw new ApiError("Comanda não encontrada.", 404);
    if (c.status !== "open") throw new ApiError("Esta comanda já foi fechada.", 409);
    return c;
  };
  Comanda.addItem = async (id, m) => {
    const c = await openComanda(id);
    const items = [...(c.items ?? [])];
    const i = items.findIndex((x) => x.menu_item_id === m.id);
    if (i >= 0) items[i] = { ...items[i], qty: items[i].qty + 1 };
    else items.push({ id: uid(), menu_item_id: m.id, name: m.name, price: m.price, qty: 1 });
    return Comanda.update(id, { items });
  };
  Comanda.changeQty = async (id, itemId, delta) => {
    const c = await openComanda(id);
    const items = (c.items ?? []).map((x) => (x.id === itemId ? { ...x, qty: x.qty + delta } : x)).filter((x) => x.qty > 0);
    return Comanda.update(id, { items });
  };

  // Modo local: o PIN de admin é criado neste aparelho (guardado com hash quando possível)
  const hashPin = async (p) => {
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("comandas:" + p));
      return "sha:" + [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch { return "plain:" + p; }
  };
  const admin = {
    needsSetup: () => !localStorage.getItem(ADMIN_KEY),
    setup: async (p) => localStorage.setItem(ADMIN_KEY, await hashPin(p)),
    verify: async (p) => {
      const saved = localStorage.getItem(ADMIN_KEY);
      return Boolean(saved) && (saved === (await hashPin(p)) || saved === "plain:" + p);
    },
  };

  return {
    mode: "local",
    admin,
    entities: { Comanda, MenuItem: entity("MenuItem") },
    subscribe: () => () => {},
    // Modo local: a foto (já reduzida) fica dentro do próprio item
    uploadImage: async (dataUrl) => dataUrl,
    imageSrc: (u) => u || "",
    backup: {
      export: () => JSON.stringify(read()),
      import: (json) => {
        const data = JSON.parse(json);
        if (typeof data !== "object" || data === null) throw new Error("invalid");
        write(data);
      },
      clear: () => write({}),
    },
  };
}

// ---------- modo servidor ----------
const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

function remoteBackend(baseUrl, pin) {
  async function api(method, path, body) {
    const headers = {};
    if (pin) headers["x-pin"] = pin;
    if (getAdminPin()) headers["x-admin-pin"] = getAdminPin();
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let res;
    try {
      res = await fetch(baseUrl + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    } catch {
      emit("backend-offline", "Sem conexão com o servidor. Verifique o Wi-Fi e se o computador central está ligado.");
      throw new ApiError("Sem conexão com o servidor.", 0);
    }
    if (res.status === 401) {
      emit("backend-offline", "PIN incorreto ou ausente. Configure na aba Conta.");
      throw new ApiError("PIN incorreto.", 401);
    }
    emit("backend-online");
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(data?.error || `Erro ${res.status}`, res.status);
    return data;
  }

  const entity = (name) => ({
    list: ({ sort = "-created_date", limit = 100 } = {}) =>
      api("GET", `/api/${name}?sort=${encodeURIComponent(sort)}&limit=${limit}`),
    get: async (id) => {
      try { return await api("GET", `/api/${name}/${encodeURIComponent(id)}`); }
      catch (e) { if (e.status === 404) return null; throw e; }
    },
    create: (data) => api("POST", `/api/${name}`, data),
    update: (id, patch) => api("PATCH", `/api/${name}/${encodeURIComponent(id)}`, patch),
    delete: (id) => api("DELETE", `/api/${name}/${encodeURIComponent(id)}`),
  });

  const Comanda = entity("Comanda");
  Comanda.addItem = (id, m) =>
    api("POST", `/api/Comanda/${encodeURIComponent(id)}/items`, { menu_item: { id: m.id, name: m.name, price: m.price } });
  Comanda.changeQty = (id, itemId, delta) =>
    api("POST", `/api/Comanda/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/qty`, { delta });

  const admin = {
    needsSetup: () => false, // no servidor, o PIN de admin é definido no iniciar.bat
    setup: async () => {},
    verify: async (p) => {
      try {
        const r = await fetch(baseUrl + "/api/admin/check", { headers: { ...(pin ? { "x-pin": pin } : {}), "x-admin-pin": p } });
        return r.ok;
      } catch { throw new ApiError("Sem conexão com o servidor.", 0); }
    },
  };

  return {
    mode: "server",
    admin,
    entities: { Comanda, MenuItem: entity("MenuItem") },
    // Modo servidor: a foto vira arquivo no computador central; o item guarda só o caminho
    uploadImage: async (dataUrl) => (await api("POST", "/api/upload", { data: dataUrl })).url,
    imageSrc: (u) => (u && u.startsWith("/img/") ? baseUrl + u : u || ""),
    // Atualização em tempo real: o servidor avisa quando qualquer aparelho altera algo.
    subscribe(cb) {
      if (typeof EventSource === "undefined") return () => {};
      const es = new EventSource(`${baseUrl}/api/events?pin=${encodeURIComponent(pin || "")}`);
      es.onmessage = () => cb();
      es.onopen = () => { emit("backend-online"); cb(); }; // também ressincroniza ao reconectar
      es.onerror = () => emit("backend-offline", "Sem conexão com o servidor. Tentando reconectar…");
      return () => es.close();
    },
  };
}

// ---------- seleção do modo ----------
export let base44 = localBackend();
export let serverUrl = "";
export const getMode = () => base44.mode;

function connectRemote(url, pin) {
  serverUrl = url;
  base44 = remoteBackend(url, pin);
}

// Testa endereço + PIN (usado na aba Conta antes de salvar)
export async function testServer(url, pin) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(`${url}/api/ping`, { signal: ctl.signal });
    const info = await r.json();
    if (!info?.ok || info.app !== "comandas") return { ok: false, error: "Esse endereço não é um servidor de comandas." };
    const a = await fetch(`${url}/api/Comanda?limit=1`, { headers: pin ? { "x-pin": pin } : {}, signal: ctl.signal });
    if (a.status === 401) return { ok: false, error: "PIN incorreto." };
    if (!a.ok) return { ok: false, error: `O servidor respondeu com erro ${a.status}.` };
    return { ok: true };
  } catch {
    return { ok: false, error: "Não consegui conectar. Confira o endereço, o Wi-Fi e se o servidor está ligado." };
  } finally {
    clearTimeout(t);
  }
}

// Chamado antes de abrir o app
export async function initBackend() {
  const cfg = getServerConfig();
  if (cfg?.url) return connectRemote(cfg.url, cfg.pin);
  if (cfg?.local) return;

  // Aberto no navegador a partir do próprio servidor? Conecta sozinho.
  const native = Boolean(window.Capacitor?.isNativePlatform?.());
  if (!native && location.protocol.startsWith("http")) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 1500);
    try {
      const info = await (await fetch(`${location.origin}/api/ping`, { signal: ctl.signal })).json();
      if (info?.ok && info.app === "comandas") {
        setServerConfig({ url: location.origin, pin: "" });
        connectRemote(location.origin, "");
      }
    } catch { /* não é o servidor: segue em modo local */ }
    finally { clearTimeout(t); }
  }
}

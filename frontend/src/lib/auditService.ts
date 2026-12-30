import { AUDIT_LOGIN_HISTORY_KEY, http, fromAxiosError } from "@/lib/apiClient";

export interface ParsedAuditItem {
  id: string;
  timestamp: string | null;
  actor: string | null;
  action: string;
  summary: string;
  detail: string | null;
  extra: Array<{ label: string; value: string }>;
  raw: string | Record<string, unknown>;
}

const TIMESTAMP_KEYS = ["timestamp", "created_at", "time", "date", "at", "ts"];
const ACTOR_KEYS = [
  "username",
  "user_name",
  "user",
  "actor",
  "performed_by",
  "by",
  "email",
  "user_id",
  "sub",
  "subject",
  "account",
  "login",
  "operator",
  "who",
  "owner",
  "author",
  "requested_by",
  "created_by",
  "updated_by",
  "modified_by",
  "deleted_by",
  "executed_by",
  "client",
  "principal",
  "identity",
  "name",
  "display_name",
  "full_name",
];
const ACTION_KEYS = [
  "action",
  "event",
  "message",
  "description",
  "operation",
  "detail",
];
const METHOD_KEYS = ["method", "http_method", "httpMethod"];
const PATH_KEYS = ["path", "url", "route", "endpoint"];

const EXTRA_LABELS: Record<string, string> = {
  method: "Método",
  http_method: "Método",
  httpMethod: "Método",
  path: "Ruta",
  url: "Ruta",
  route: "Ruta",
  endpoint: "Ruta",
  status_code: "Código de estado",
  statusCode: "Código de estado",
  status: "Código de estado",
  ip: "IP",
  client_ip: "IP del cliente",
  user_agent: "Navegador",
};

interface ResourceInfo {
  singular: string;
  plural: string;
  def: string;
  indef: string;
}

const RESOURCES: Record<string, ResourceInfo> = {
  users: {
    singular: "usuario",
    plural: "usuarios",
    def: "el usuario",
    indef: "un usuario",
  },
  technicians: {
    singular: "técnico",
    plural: "técnicos",
    def: "el técnico",
    indef: "un técnico",
  },
  devices: {
    singular: "equipo",
    plural: "equipos",
    def: "el equipo",
    indef: "un equipo",
  },
  reports: {
    singular: "reporte",
    plural: "reportes",
    def: "el reporte",
    indef: "un reporte",
  },
  settings: {
    singular: "configuración",
    plural: "configuraciones",
    def: "la configuración",
    indef: "una configuración",
  },
  workshop: {
    singular: "configuración del taller",
    plural: "configuraciones del taller",
    def: "la configuración del taller",
    indef: "una configuración del taller",
  },
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function toText(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function getFieldText(
  obj: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === "string" && value.trim() !== "") return value.trim();
    if (typeof value === "number") return String(value);
  }
  return null;
}

function extractStatus(obj: Record<string, unknown>): string | null {
  const candidate = obj.status_code ?? obj.statusCode ?? obj.status;
  if (typeof candidate === "number") return String(candidate);
  if (typeof candidate === "string" && /^\d{3}$/.test(candidate.trim())) {
    return candidate.trim();
  }
  return null;
}

function extractActor(obj: Record<string, unknown>): string | null {
  for (const key of ACTOR_KEYS) {
    const value = obj[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
    if (isRecord(value)) {
      for (const nestedKey of [
        "username",
        "user_name",
        "name",
        "email",
        "sub",
        "id",
      ]) {
        const nested = value[nestedKey];
        if (typeof nested === "string" && nested.trim()) return nested.trim();
      }
    }
  }
  return null;
}

/* ---------------- Historial de logins capturados por el frontend ---------------- */

interface StoredLogin {
  username: string;
  at: number;
}

function getLoginHistory(): StoredLogin[] {
  try {
    const raw = window.sessionStorage.getItem(AUDIT_LOGIN_HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is StoredLogin =>
        isRecord(item) &&
        typeof item.username === "string" &&
        item.username.trim() !== "" &&
        typeof item.at === "number" &&
        Number.isFinite(item.at),
    );
  } catch {
    return [];
  }
}

function isSuccessfulLogin(
  methodRaw: string | null,
  pathRaw: string | null,
  statusRaw: string | null,
): boolean {
  if (!methodRaw || !pathRaw) return false;
  const method = methodRaw.toUpperCase();
  const path = pathRaw.split("?")[0].replace(/\/+$/, "").toLowerCase();
  const status = statusRaw !== null ? Number(statusRaw) : NaN;
  return (
    method === "POST" &&
    path === "/auth/login" &&
    !Number.isNaN(status) &&
    status >= 200 &&
    status < 300
  );
}

function isLoginItem(item: ParsedAuditItem): boolean {
  const raw = item.raw;
  if (isRecord(raw)) {
    const method = getFieldText(raw, METHOD_KEYS);
    const path = getFieldText(raw, PATH_KEYS);
    const status = extractStatus(raw);
    return isSuccessfulLogin(method, path, status);
  }
  if (typeof raw === "string") {
    const methodMatch = raw.match(/\bmethod[:=]\s*(POST)\b/i);
    const pathMatch = raw.match(/\bpath[:=]\s*([^\s,;]+)/i);
    const statusMatch = raw.match(/\bstatus(?:_code)?[:=]\s*(\d{3})\b/i);
    return isSuccessfulLogin(
      methodMatch?.[1] ?? null,
      pathMatch?.[1] ?? null,
      statusMatch?.[1] ?? null,
    );
  }
  return false;
}

/**
 * Asigna usuario a los logins SOLO si fueron capturados por este frontend
 * y coinciden en tiempo (ventana de 2 minutos, emparejamiento uno a uno).
 * No infiere por eventos posteriores ni por la sesión actual.
 */
function assignLoginActors(items: ParsedAuditItem[]): ParsedAuditItem[] {
  const history = getLoginHistory();
  if (history.length === 0) return items;

  const loginEntries = items.filter((item) => !item.actor && isLoginItem(item));
  if (loginEntries.length === 0) return items;

  const WINDOW_MS = 2 * 60 * 1000;
  const usedHistory = new Set<number>();
  const pairs: Array<{ entry: ParsedAuditItem; hIndex: number; diff: number }> =
    [];

  for (const entry of loginEntries) {
    if (!entry.timestamp) continue;
    const t = Date.parse(entry.timestamp);
    if (Number.isNaN(t)) continue;

    for (let i = 0; i < history.length; i++) {
      const diff = Math.abs(t - history[i].at);
      if (diff <= WINDOW_MS) {
        pairs.push({ entry, hIndex: i, diff });
      }
    }
  }

  pairs.sort((a, b) => a.diff - b.diff);

  for (const pair of pairs) {
    if (pair.entry.actor) continue;
    if (usedHistory.has(pair.hIndex)) continue;
    pair.entry.actor = history[pair.hIndex].username;
    usedHistory.add(pair.hIndex);
  }

  return items;
}

const AUTH_SUMMARY_RE =
  /^(Inició sesión|Intentó iniciar sesión|Cerró sesión|Renovó la sesión)/i;

/** Texto visible para el actor: nunca inventa un usuario. */
export function displayActor(item: ParsedAuditItem): string {
  if (item.actor) return item.actor;
  return AUTH_SUMMARY_RE.test(item.summary) ? "Desconocido" : "Sistema";
}

/* ---------------- Descripción legible ---------------- */

function describeRequest(
  methodRaw: string,
  pathRaw: string,
  statusRaw: string | null,
): string {
  const method = methodRaw.toUpperCase();
  const path = pathRaw.split("?")[0].replace(/\/+$/, "") || "/";
  const segments = path.split("/").filter(Boolean);
  const resource = (segments[0] ?? "").toLowerCase();
  const rawId = segments[1];
  const id = rawId ? decodeURIComponent(rawId) : null;
  const status = statusRaw !== null ? Number(statusRaw) : null;
  const isError = status !== null && !Number.isNaN(status) && status >= 400;

  let text = "";

  if (resource === "auth") {
    const action = (id ?? "").toLowerCase();
    if (action === "login") {
      text = isError ? "Intentó iniciar sesión" : "Inició sesión";
    } else if (action === "logout") {
      text = "Cerró sesión";
    } else if (action === "refresh") {
      text = "Renovó la sesión";
    } else {
      text = `Acción de autenticación (${path})`;
    }
  } else if (resource === "reports" && id === "summary") {
    text = "Consultó el resumen de reportes";
  } else if (resource === "audit") {
    text = "Consultó el registro de actividad";
  } else {
    const info = RESOURCES[resource];
    if (info) {
      if (method === "GET") {
        text = id
          ? `Consultó ${info.def} «${id}»`
          : `Consultó la lista de ${info.plural}`;
      } else if (method === "POST") {
        text = id ? `Creó ${info.def} «${id}»` : `Creó ${info.indef}`;
      } else if (method === "PUT" || method === "PATCH") {
        text = id ? `Editó ${info.def} «${id}»` : `Editó ${info.def}`;
      } else if (method === "DELETE") {
        text = id ? `Eliminó ${info.def} «${id}»` : `Eliminó ${info.indef}`;
      }
    }
  }

  if (!text) {
    const verb =
      method === "GET"
        ? "Consultó"
        : method === "POST"
          ? "Creó"
          : method === "PUT" || method === "PATCH"
            ? "Actualizó"
            : method === "DELETE"
              ? "Eliminó"
              : method;
    text = `${verb} ${path}`;
  }

  if (isError) text += ` (error ${status})`;
  return text;
}

function describeStringLine(line: string): string | null {
  const methodMatch = line.match(
    /\bmethod[:=]\s*(GET|POST|PUT|PATCH|DELETE)\b/i,
  );
  const pathMatch = line.match(/\bpath[:=]\s*([^\s,;]+)/i);
  const statusMatch = line.match(/\bstatus(?:_code)?[:=]\s*(\d{3})\b/i);
  if (methodMatch && pathMatch) {
    return describeRequest(
      methodMatch[1],
      pathMatch[1],
      statusMatch?.[1] ?? null,
    );
  }

  const simple = line.match(/\b(GET|POST|PUT|PATCH|DELETE)\s+(\/[^\s]+)/i);
  if (simple) {
    const statusSimple = line.match(/\s(\d{3})\b/);
    return describeRequest(simple[1], simple[2], statusSimple?.[1] ?? null);
  }

  return null;
}

function extractArray(raw: unknown): unknown[] | null {
  if (Array.isArray(raw)) return raw;
  if (isRecord(raw)) {
    for (const key of [
      "items",
      "entries",
      "logs",
      "results",
      "activity",
      "audit",
      "data",
    ]) {
      if (Array.isArray(raw[key])) return raw[key] as unknown[];
    }
  }
  return null;
}

/* ---------------- Parseo ---------------- */

function parseObjectEntry(
  obj: Record<string, unknown>,
  index: number,
): ParsedAuditItem {
  let timestamp: string | null = null;
  const actor = extractActor(obj);
  let action = "";
  let detail: string | null = null;
  const extra: Array<{ label: string; value: string }> = [];

  for (const key of TIMESTAMP_KEYS) {
    if (typeof obj[key] === "string" || typeof obj[key] === "number") {
      timestamp = String(obj[key]);
      break;
    }
  }
  for (const key of ACTION_KEYS) {
    if (typeof obj[key] === "string" && obj[key].trim()) {
      action = obj[key].trim();
      break;
    }
  }

  const method = getFieldText(obj, METHOD_KEYS);
  const path = getFieldText(obj, PATH_KEYS);
  const status = extractStatus(obj);

  const used = new Set([
    "id",
    "_id",
    ...TIMESTAMP_KEYS,
    ...ACTOR_KEYS,
    ...ACTION_KEYS,
  ]);
  for (const [key, value] of Object.entries(obj)) {
    if (used.has(key) || value === null || value === undefined) continue;
    if (key === "detail" && action) {
      detail = toText(value);
      continue;
    }
    const label =
      key === "status"
        ? /^\d{3}$/.test(toText(value))
          ? "Código de estado"
          : "Estado"
        : (EXTRA_LABELS[key] ?? key);
    extra.push({ label, value: toText(value) });
  }

  const fallbackText =
    (detail ?? extra.map((e) => `${e.label}: ${e.value}`).join(" · ")) ||
    "Evento";
  const summary =
    method && path
      ? describeRequest(method, path, status)
      : action || fallbackText;
  if (!action) action = fallbackText;

  return {
    id: String(obj.id ?? obj._id ?? `entry-${index}`),
    timestamp,
    actor,
    action,
    summary,
    detail,
    extra,
    raw: obj,
  };
}

function parseStringLine(line: string, index: number): ParsedAuditItem {
  const trimmed = line.trim();

  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isRecord(parsed)) return parseObjectEntry(parsed, index);
      if (Array.isArray(parsed) && parsed.length > 0 && isRecord(parsed[0])) {
        return parseObjectEntry(parsed[0] as Record<string, unknown>, index);
      }
    } catch {
      // sigue como texto
    }
  }

  const tsMatch = trimmed.match(
    /(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)/,
  );
  const timestamp = tsMatch ? tsMatch[1] : null;

  const actorMatch =
    trimmed.match(/(?:user(?:name)?|actor|user)[=:]\s*([^\s,;]+)/i) ??
    trimmed.match(/\[([^\]]+)\]\s*(?:\d{4}-|$)/);
  const actor = actorMatch ? actorMatch[1] : null;

  return {
    id: `line-${index}`,
    timestamp,
    actor,
    action: trimmed,
    summary: describeStringLine(trimmed) ?? trimmed,
    detail: null,
    extra: [],
    raw: trimmed,
  };
}

export function parseAuditLog(raw: unknown): ParsedAuditItem[] {
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    if (
      (trimmed.startsWith("[") && trimmed.endsWith("]")) ||
      (trimmed.startsWith("{") && trimmed.endsWith("}"))
    ) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        const arr = extractArray(parsed);
        if (arr) {
          return assignLoginActors(
            arr.map((item, i) =>
              isRecord(item)
                ? parseObjectEntry(item, i)
                : parseStringLine(toText(item), i),
            ),
          );
        }
        if (isRecord(parsed)) {
          return assignLoginActors([parseObjectEntry(parsed, 0)]);
        }
      } catch {
        // texto plano
      }
    }

    return assignLoginActors(
      trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map(parseStringLine),
    );
  }

  const arr = extractArray(raw);
  if (arr) {
    return assignLoginActors(
      arr.map((item, i) =>
        isRecord(item)
          ? parseObjectEntry(item, i)
          : parseStringLine(toText(item), i),
      ),
    );
  }

  if (isRecord(raw)) return assignLoginActors([parseObjectEntry(raw, 0)]);
  return [];
}

export function sortAuditDesc(items: ParsedAuditItem[]): ParsedAuditItem[] {
  const withTime = items.map((item, idx) => ({
    item,
    idx,
    time: item.timestamp ? Date.parse(item.timestamp) : NaN,
  }));

  const validTimes = withTime.filter((x) => !Number.isNaN(x.time));

  if (validTimes.length >= 2) {
    return withTime
      .sort((a, b) => {
        if (Number.isNaN(a.time) || Number.isNaN(b.time)) return b.idx - a.idx;
        return b.time - a.time;
      })
      .map((x) => x.item);
  }

  return [...items].reverse();
}

export function getLatestAuditItems(
  items: ParsedAuditItem[],
  count: number,
): ParsedAuditItem[] {
  if (items.length === 0) return [];
  return sortAuditDesc(items).slice(0, count);
}

export async function getAuditLog(limit = 100): Promise<ParsedAuditItem[]> {
  try {
    const { data } = await http.get<unknown>("/audit", { params: { limit } });
    return parseAuditLog(data);
  } catch (err) {
    throw fromAxiosError(err);
  }
}

export const AUDIT_UPDATED_EVENT = "audit:updated";

export function notifyAuditChanged(): void {
  window.dispatchEvent(new Event(AUDIT_UPDATED_EVENT));
}

/**
 * Cliente HTTP tipado para el API REST en Rust.
 *
 * - Por defecto usa el proxy del mismo origen (`/api/v1`), que reenvía al
 *   backend configurado en la variable de entorno `RUST_API_URL`.
 * - Si se define `NEXT_PUBLIC_API_URL` (p. ej. `https://api.midominio.com/api/v1`),
 *   el navegador llama directamente al backend Rust (que ya habilita CORS).
 */

const configuredBase = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

export const API_BASE_URL = configuredBase || "/api/v1";
export const USES_DIRECT_API = Boolean(configuredBase);

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, QueryValue>;
  timeoutMs?: number;
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const params = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      params.set(key, String(value));
    }
  }
  const qs = params.toString();
  return `${API_BASE_URL}${normalizedPath}${qs ? `?${qs}` : ""}`;
}

export const AUTH_TOKEN_KEY = "funeraria.access_token";
export const AUTH_EXPIRATION_KEY = "funeraria.access_token_expires_at";
export const AUTH_USER_KEY = "funeraria.auth_user";

function getSessionToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function extractErrorMessage(data: unknown, fallback: string) {
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.error === "string") return record.error;
    if (typeof record.message === "string") return record.message;
  }
  return fallback;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { query, body, timeoutMs = 15000, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  const hasJsonBody = body !== undefined && body !== null;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const token = getSessionToken();
    const response = await fetch(buildUrl(path, query), {
      ...rest,
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(hasJsonBody && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: hasJsonBody ? (isFormData ? (body as FormData) : JSON.stringify(body)) : undefined,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const raw = await response.text();
    let data: unknown = undefined;
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = raw;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:unauthorized"));
      }
      throw new ApiError(
        extractErrorMessage(data, `Error ${response.status} al comunicarse con el API`),
        response.status,
        data,
      );
    }

    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("El API tardó demasiado en responder", 408);
    }
    throw new ApiError(
      "No fue posible conectar con el API. Verifica que el servidor Rust esté disponible.",
      0,
      error,
    );
  } finally {
    clearTimeout(timeout);
  }
}

export function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Ocurrió un error inesperado";
}

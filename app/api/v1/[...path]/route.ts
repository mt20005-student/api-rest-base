import { NextResponse, type NextRequest } from "next/server";
import { handleMockRequest } from "@/lib/mock/backend";

export const dynamic = "force-dynamic";

/**
 * Proxy hacia el API REST en Rust.
 *
 * - Si `RUST_API_URL` (o `API_URL`) está definida, reenvía la petición al
 *   backend real: `/api/v1/<path>` → `${RUST_API_URL}/api/v1/<path>` y
 *   `/api/v1/health` → `${RUST_API_URL}/health`.
 * - Si no está definida, responde con el backend de demostración en memoria
 *   que implementa el mismo contrato, para que el preview sea funcional.
 */
function getUpstreamOrigin() {
  const value = process.env.RUST_API_URL ?? process.env.API_URL ?? "";
  return value.trim().replace(/\/+$/, "");
}

type RouteContext = { params: Promise<{ path?: string[] }> };

async function handle(request: NextRequest, context: RouteContext) {
  const { path = [] } = await context.params;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const upstream = getUpstreamOrigin();

  if (!upstream) {
    let body: unknown;
    if (method !== "GET" && method !== "HEAD" && method !== "DELETE") {
      const raw = await request.text();
      if (raw) {
        try {
          body = JSON.parse(raw);
        } catch {
          return NextResponse.json({ error: "El cuerpo de la petición no es JSON válido" }, { status: 400 });
        }
      }
    }

    const result = await handleMockRequest(method, path, url.searchParams, body);
    if (result.status === 204) {
      return new NextResponse(null, { status: 204 });
    }
    return NextResponse.json(result.body ?? {}, {
      status: result.status,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const segments = path.filter(Boolean);
  const targetUrl =
    segments.length === 1 && segments[0] === "health"
      ? `${upstream}/health`
      : `${upstream}/api/v1/${segments.join("/")}${url.search}`;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  const accept = request.headers.get("accept");
  const authorization = request.headers.get("authorization");
  if (contentType) headers.set("content-type", contentType);
  if (accept) headers.set("accept", accept);
  if (authorization) headers.set("authorization", authorization);

  const init: RequestInit = { method, headers, cache: "no-store" };
  if (method !== "GET" && method !== "HEAD") {
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  try {
    const response = await fetch(targetUrl, init);
    const responseHeaders = new Headers();
    const responseContentType = response.headers.get("content-type");
    if (responseContentType) responseHeaders.set("content-type", responseContentType);
    responseHeaders.set("Cache-Control", "no-store");

    if (response.status === 204) {
      return new NextResponse(null, { status: 204, headers: responseHeaders });
    }

    return new NextResponse(await response.arrayBuffer(), {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        error: `No se pudo conectar con el API Rust en ${upstream}. Verifica que el servidor esté encendido.`,
      },
      { status: 502 },
    );
  }
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE, handle as PUT };

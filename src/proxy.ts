import { NextResponse, type NextRequest } from "next/server";

/**
 * Checagem otimista: sem o cookie do perfil de demonstração, manda para /entrar guardando a página pedida.
 * A checagem de verdade (perfil válido e vínculo com a organização) fica no layout da área privada.
 */
const DEMO_SESSION_COOKIE = "hype_demo_profile";

export function proxy(request: NextRequest) {
  if (request.cookies.has(DEMO_SESSION_COOKIE)) return NextResponse.next();
  const url = new URL("/entrar", request.url);
  url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/app", "/app/:path*"],
};

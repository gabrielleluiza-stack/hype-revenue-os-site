/** Destino depois de entrar: só caminhos da área privada, nunca outro site. */
export function safeNext(next: string | undefined | null): string {
  return next && /^\/app(\/[a-z0-9-]+)*\/?$/.test(next) ? next : "/app";
}

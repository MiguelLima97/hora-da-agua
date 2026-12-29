const LOCAL = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Exige a verificação completa do certificado (cadeia e nome) de qualquer banco fora deste
 * computador, seja qual for o `sslmode` escrito na URL.
 *
 * @param {string} url
 * @returns {string}
 */
export function verifiedDatabaseUrl(url) {
  const parsed = URL.parse(url);
  // A mensagem nunca leva o valor, que tem a senha.
  if (!parsed) throw new Error("DATABASE_URL não é uma URL válida");
  // `?host=` e `?hostaddr=` trocam o destino: só é local se todos os que a URL cita forem.
  const hosts = [parsed.hostname, ...parsed.searchParams.getAll("host"), ...parsed.searchParams.getAll("hostaddr")];
  if (hosts.every((host) => LOCAL.has(host))) return url;
  parsed.searchParams.set("sslmode", "verify-full");
  // Este parâmetro traria de volta o sentido fraco dos outros modos.
  parsed.searchParams.delete("uselibpqcompat");
  return parsed.toString();
}

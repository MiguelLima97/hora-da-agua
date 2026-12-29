import { Client } from "pg";
import { afterEach, describe, expect, test, vi } from "vitest";
import { verifiedDatabaseUrl } from "../../scripts/database-url.mjs";

const mode = (url: string) => new URL(url).searchParams.get("sslmode");

const NEON = "postgresql://usuario:senha@ep-x-pooler.sa-east-1.aws.neon.tech/banco";

afterEach(() => vi.restoreAllMocks());

/** Como o `pg` entende a URL: a opção de TLS e os avisos que ele emite. */
function read(url: string) {
  // O `pg` avisa uma vez por processo: por isso os casos também conferem o `sslmode` gerado.
  const warning = vi.spyOn(process, "emitWarning").mockImplementation(() => {});
  const client = new Client({ connectionString: url }) as unknown as { ssl: unknown };
  return { ssl: client.ssl, warnings: warning.mock.calls.length };
}

describe("certificado do banco", () => {
  test.each([
    "?sslmode=require",
    "?sslmode=require&channel_binding=require",
    "?sslmode=prefer",
    "?sslmode=verify-ca",
    "?sslmode=no-verify",
    "?sslmode=disable",
    "?sslmode=require&uselibpqcompat=true",
    "?ssl=false",
    "",
  ])("fora deste computador, %j vira verificação completa, sem aviso", (query) => {
    const url = verifiedDatabaseUrl(NEON + query);
    expect(mode(url)).toBe("verify-full");
    expect(read(url)).toEqual({ ssl: {}, warnings: 0 });
  });

  test("usuário, senha, host e banco não mudam", () => {
    const url = new URL(verifiedDatabaseUrl(`${NEON}?sslmode=require`));
    expect([url.username, url.password, url.host, url.pathname]).toEqual([
      "usuario",
      "senha",
      "ep-x-pooler.sa-east-1.aws.neon.tech",
      "/banco",
    ]);
  });

  test.each(["localhost", "127.0.0.1"])("o banco local (%s) fica como está", (host) => {
    const url = `postgres://postgres:postgres@${host}:55432/postgres?sslmode=disable`;
    expect(verifiedDatabaseUrl(url)).toBe(url);
  });

  // `host` e `hostaddr` trocam o destino de verdade, seja o que estiver escrito antes da barra.
  test.each(["host", "hostaddr"])("um `%s` de fora na URL não passa por local", (name) => {
    const url = `postgres://u:senha@localhost/banco?${name}=banco.remoto.example&sslmode=require`;
    expect(mode(verifiedDatabaseUrl(url))).toBe("verify-full");
  });

  test("URL ilegível: erro sem o valor", () => {
    expect(() => verifiedDatabaseUrl("isto não é url com senha")).toThrow(
      /^DATABASE_URL não é uma URL válida$/,
    );
  });
});

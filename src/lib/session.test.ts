import { cookies } from "next/headers";
import { beforeAll, beforeEach, describe, expect, test, vi } from "vitest";
import { isValidSession, requireSession, sessionToken } from "@/lib/session";

// Só o que é do Next: os cookies do pedido, com os tipos do pacote real.
vi.mock("next/headers", () => ({ cookies: vi.fn() }));

beforeAll(() => {
  process.env.ACCESS_CODE = "codigo-de-teste";
  process.env.SESSION_SECRET = "segredo-de-sessao-so-para-os-testes";
});

describe("cookie de acesso: trocar o código desconecta os aparelhos", () => {
  test("o cookie emitido vale", () => {
    expect(isValidSession(sessionToken())).toBe(true);
  });

  test("cookie adulterado, ausente ou de outro código não vale", () => {
    const token = sessionToken();
    const tampered = token.slice(0, -1) + (token.endsWith("A") ? "B" : "A");
    expect(isValidSession(tampered)).toBe(false);
    expect(isValidSession(`${token}x`)).toBe(false);
    expect(isValidSession(undefined)).toBe(false);
    expect(isValidSession("")).toBe(false);
    expect(isValidSession(sessionToken("outro-codigo"))).toBe(false);
  });
});

describe("renovação do cookie a cada gravação", () => {
  type Store = Awaited<ReturnType<typeof cookies>>;
  const set = vi.fn<Store["set"]>();
  let current: string | undefined;

  beforeEach(() => {
    set.mockClear();
    const get = (name: string) =>
      name === "session" && current ? { name, value: current } : undefined;
    vi.mocked(cookies).mockResolvedValue({ get, set } as Pick<Store, "get" | "set"> as Store);
  });

  test("com acesso, grava de novo o cookie por mais 400 dias", async () => {
    current = sessionToken();
    await requireSession();
    expect(set.mock.calls).toEqual([
      [
        "session",
        sessionToken(),
        { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 400 * 86400 },
      ],
    ]);
  });

  test("sem acesso, vai para a tela do código e não grava", async () => {
    current = "outro";
    await expect(requireSession()).rejects.toThrow("NEXT_REDIRECT");
    expect(set).not.toHaveBeenCalled();
  });
});

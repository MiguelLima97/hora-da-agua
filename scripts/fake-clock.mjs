/**
 * Só para rodar localmente (scripts/local.mjs): faz o relógio começar em FAKE_NOW e seguir correndo.
 * O deslocamento é calculado uma vez e passa aos processos filhos.
 */
const RealDate = Date;
const fakeNow = process.env.FAKE_NOW;

if (fakeNow) {
  process.env.FAKE_CLOCK_OFFSET_MS ??= String(RealDate.parse(fakeNow) - RealDate.now());
  const offset = Number(process.env.FAKE_CLOCK_OFFSET_MS);
  if (!Number.isFinite(offset)) throw new Error("FAKE_NOW não é uma data válida");

  const now = () => RealDate.now() + offset;
  globalThis.Date = new Proxy(RealDate, {
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [now()], newTarget),
    apply: () => new RealDate(now()).toString(),
    get: (target, key, receiver) => (key === "now" ? now : Reflect.get(target, key, receiver)),
  });
}

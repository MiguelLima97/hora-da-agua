/** Variáveis do servidor, conferidas no primeiro uso: o build roda sem nenhuma delas. */
const MIN_LENGTH = {
  DATABASE_URL: 1,
  ACCESS_CODE: 8,
  SESSION_SECRET: 32,
  CRON_SECRET: 16,
  VAPID_PUBLIC_KEY: 1,
  VAPID_PRIVATE_KEY: 1,
  APP_URL: 1,
} as const;

export type EnvName = keyof typeof MIN_LENGTH;

const checked = new Map<EnvName, string>();

export function env(name: EnvName): string {
  let value = checked.get(name);
  if (value === undefined) {
    value = process.env[name] ?? "";
    // A mensagem nunca leva o valor.
    if (value.length < MIN_LENGTH[name]) {
      throw new Error(`Variável ${name} ausente ou com menos de ${MIN_LENGTH[name]} caracteres`);
    }
    checked.set(name, value);
  }
  return value;
}

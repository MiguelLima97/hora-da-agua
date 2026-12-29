# Hora da Água

App web para celular que registra a água do dia, mostra quanto falta para a meta e avisa quando o ritmo está atrasado. No iPhone, é instalado pela Tela de Início e aparece com o nome "Água".

## O problema

Beber água ao longo do dia é fácil de esquecer, e um lembrete em horário fixo, que toca mesmo para quem já bebeu, logo passa a ser ignorado. O app precisa que registrar custe um toque e que o aviso só chegue quando há algo a fazer.

É um app de uso pessoal: uma pessoa, um código de acesso, sem cadastro.

## Funções

- Meta diária calculada pelo peso (35 ml por kg por padrão, ajustável de 20 a 60).
- Registro com um toque (700 ml ou 200 ml) ou com outro valor.
- Correção de hoje e de ontem: apagar um registro ou incluir o que faltou. O que entra depois aparece como "Incluído depois".
- Histórico dos 30 dias anteriores, cada um com a meta que valia na época.
- Notificações às 11h, 15h e 19h, só quando o total está abaixo do ritmo esperado.
- Aviso quando um registro não é salvo, por exemplo sem internet.

## Telas

Geradas no app local, com dados inventados.

| Hoje | Ontem |
|---|---|
| ![Tela Hoje, com total, meta, botões de registro e a lista do dia](docs/hoje.png) | ![Tela Ontem, com um registro incluído depois](docs/ontem.png) |

| Histórico | Sem internet |
|---|---|
| ![Tela Histórico, com o total e a meta de cada dia](docs/historico.png) | ![Tela Hoje com o aviso de que o registro não foi salvo](docs/sem-internet.png) |

## Stack

- Next.js 16 (App Router, Server Actions) e React 19, em TypeScript
- Tailwind CSS 4
- Postgres (Neon), com SQL direto pelo `pg`
- Web Push (`web-push`) e um service worker, sem app nativo
- Vercel, com o agendador que dispara os lembretes
- Vitest e PGlite (Postgres em memória) nos testes; Playwright para gerar as telas

## Decisões técnicas

**O dia é o de São Paulo, calculado no servidor.** O servidor roda em UTC e o relógio do aparelho pode estar em outro fuso. A data de cada registro é a do momento do toque em `America/Sao_Paulo`, e os testes cobrem a virada do dia (`src/lib/time.ts`).

**Lembrete só para quem está atrasado.** O ritmo esperado é 20% da meta às 11h, 50% às 15h e 80% às 19h. Quem já chegou lá não recebe nada, e o texto do aviso diz quantos ml faltam (`src/lib/reminder.ts`).

**Um envio por horário.** O agendador dispara duas vezes em cada hora. Antes de enviar, o app grava a chave (dia, horário) no banco, e a chave primária deixa passar uma chamada só. Se nenhum aparelho receber, a trava é desfeita para o disparo seguinte tentar de novo. Inscrições expiradas são apagadas.

**Acesso por código, com bloqueio.** Cinco erros bloqueiam as tentativas por 15 minutos. A tentativa é contada no banco antes da comparação, para que pedidos simultâneos não passem do limite. O cookie é um HMAC do código: trocar o código desconecta todos os aparelhos (`src/lib/access.ts` e `src/lib/session.ts`).

**A meta não reescreve o passado.** Mudar o peso vale a partir de hoje. Cada dia do histórico continua com a meta que tinha.

## Como rodar localmente

Precisa de Node 24.15 ou mais novo. Não é preciso instalar Postgres nem configurar variáveis.

```bash
npm ci
npm run build
npm run local
```

Abra `http://localhost:3000` e entre com o código `codigo-local`. O banco fica em memória e é apagado ao encerrar.

`PORT` muda a porta e `FAKE_NOW` muda o relógio, por exemplo `FAKE_NOW=2027-03-17T18:20:00Z npm run local`.

Para publicar, as variáveis do servidor estão em `.env.example`, e `npm run migrate` cria as tabelas no banco de `DATABASE_URL`.

## Como testar

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Os testes rodam com Postgres em memória e cobrem as regras de meta, correção, histórico, lembrete, acesso e fuso.

Para gerar as telas de novo:

```bash
npx playwright install chromium
npm run build
npm run screenshots
```

## Como foi feito

O projeto foi desenvolvido com o Claude Code, num workflow próprio.

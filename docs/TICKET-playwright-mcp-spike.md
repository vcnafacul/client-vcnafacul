# TICKET — Configurar Playwright MCP no client-vcnafacul (spike de geração de testes com IA)

**Tipo:** Spike / Experimento
**Projeto:** client-vcnafacul
**Relacionado a:** `e2e-vcnafacul/docs/plano-geral.md` (Fase 1) e `fase-1-implementacao.md` (T-009)
**Tamanho:** P (≈ meio dia)

---

## Contexto

Os testes E2E do frontend hoje são limitados. Queremos experimentar a **geração de testes assistida por IA** usando o **Playwright MCP oficial + Claude**, rodando a partir do `client-vcnafacul` para aproveitar a visibilidade do código-fonte (melhores seletores).

Importante: o MCP **não fica "instalado no repositório"** — ele é um servidor que o Claude consome. "Configurar no projeto" = deixar a config (`.mcp.json`) na raiz do client para o Claude Code detectar ao abrir a pasta. Para *gerar* testes basta o app rodando; instalar o Playwright no client só é necessário para *rodar* os specs localmente aqui.

## Objetivo

Habilitar o Claude a, via Playwright MCP, dirigir o app local do `client-vcnafacul` e gerar um teste E2E de exemplo — validando a qualidade da geração antes de investir na Fase 1 do `e2e-vcnafacul`.

---

## Pré-requisitos

- App local no ar: `yarn dev` (Vite em `http://localhost:5173`) ou stack completo via `docker-compose`/`run_qa.sh`.
- Node LTS instalado.
- Claude Code (ou Claude Desktop) no computador.

## Tarefas

1. **Configurar o MCP para o Claude Code** — criar `.mcp.json` na raiz do `client-vcnafacul`:
   ```json
   {
     "mcpServers": {
       "playwright": {
         "command": "npx",
         "args": ["@playwright/mcp@latest"]
       }
     }
   }
   ```
   *(Alternativa Claude Desktop: adicionar o mesmo bloco em `claude_desktop_config.json`.)*

2. **Garantir o app local rodando** em `http://localhost:5173` antes de acionar o Claude.

3. **(Opcional, só para rodar specs aqui)** instalar o Playwright como dev dependency, seguindo o padrão yarn do projeto:
   ```bash
   yarn add -D @playwright/test && npx playwright install
   ```
   ⚠️ Se fizer isso, é só para o spike. A suíte definitiva mora no `e2e-vcnafacul` (decisão de repo separado) — não deixar a suíte oficial crescer dentro do client.

4. **Definir onde salvar o spec gerado:**
   - Recomendado: apontar o Claude para salvar em `../e2e-vcnafacul/tests/` (repo separado).
   - Ou, se for descartável: uma pasta temporária `client-vcnafacul/e2e-experiments/` (adicionar ao `.gitignore`).

5. **Executar o spike:** pedir ao Claude, via MCP, algo como
   *"Abra http://localhost:5173/login, inspecione a tela e gere um teste Playwright (TypeScript) que faz login com um usuário válido e verifica a ida ao dashboard."*

6. **Avaliar e registrar:** qualidade dos seletores gerados, se o teste roda, e o que precisou ajustar à mão.

---

## Critério de aceite

- `.mcp.json` presente na raiz do client (ou config equivalente no Claude Desktop) e documentado.
- O Claude consegue, via MCP, navegar no app local e **gerar um `.spec.ts` de exemplo**.
- Registro curto do aprendizado do spike (funcionou? seletores bons? vale seguir?) anexado a este ticket ou ao `e2e-vcnafacul`.

## Fora de escopo

- Suíte definitiva de testes (isso é a Fase 1 do `e2e-vcnafacul`).
- Pipeline/CI e cockpit.

## Segurança

- Não colocar segredos/credenciais no `.mcp.json`.
- Credenciais de usuário de teste ficam em variáveis de ambiente, nunca commitadas.

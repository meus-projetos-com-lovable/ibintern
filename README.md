# IbIntern — Front-end

Interface web do sistema de gestão de estágios obrigatórios do Ibmec, para alunos, Secretaria e Coordenação.

A API (Django) fica em outro repositório: [Projetos-de-Extensao/PBE_26.1_8002_III](https://github.com/Projetos-de-Extensao/PBE_26.1_8002_III).

## Tecnologias

React 19 · TanStack Start (SSR), Router e Query · Tailwind CSS · shadcn/ui · Recharts · Zustand · Vitest · Playwright

## Telas

| Perfil      | Telas                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------- |
| Aluno       | Meu estágio (com o "Próximo passo" de cada etapa), envio de contrato e relatório, perfil e grade horária |
| Secretaria  | Contratos para validar, alunos, minhas avaliações, indicadores                                           |
| Coordenação | Relatórios para avaliar, alunos da área, minhas avaliações, indicadores da área                          |
| Todos       | Login, primeiro acesso, esqueci minha senha, termos de uso e privacidade (`/privacidade`)                |

## Como rodar

Pré-requisitos: Node.js 22+ e a API rodando (veja o README da API).

```bash
cp .env.example .env      # VITE_API_BASE_URL=http://localhost:8000
npm ci
npm run dev               # http://localhost:5173
```

Para subir API + front juntos com Docker, clone os dois repositórios lado a lado e, na pasta da API, rode `docker compose --profile front up --build`.

```
pasta-de-projetos/
├── PBE_26.1_8002_III/   # API
└── ibintern/            # este repositório
```

Em desenvolvimento, a tela de login mostra botões de **acesso rápido** com as contas do `seed.py` da API (senha `senha123`).

## Testes

```bash
npm run lint && npx tsc --noEmit   # qualidade e tipos
npm test                           # testes unitários (Vitest)
npm run build                      # build de produção
```

**Ponta a ponta (Playwright):** com a API rodando com o `seed.py` e o front em `npm run dev`:

```bash
npx playwright install chromium    # uma vez (ou use um navegador instalado: PW_CHANNEL=msedge)
npm run test:e2e
```

O GitHub Actions roda tudo isso em cada push e pull request. Os testes de ponta a ponta sobem a API automaticamente: se a API tiver uma branch **com o mesmo nome** da branch do front, ela é usada (para testar mudanças feitas nos dois repositórios ao mesmo tempo); senão, usa a `main` da API.

## Deploy

O build de produção é um servidor Node com renderização no servidor (SSR):

```bash
VITE_API_BASE_URL=https://sua-api npm run build   # a URL da API entra no build
npm start                                        # node .output/server/index.mjs (porta PORT, padrão 3000)
```

Com Docker:

```bash
docker build --target prod --build-arg VITE_API_BASE_URL=https://sua-api -t ibintern-front .
docker run -p 3000:3000 ibintern-front
```

Na API, inclua a URL pública do front em `CORS_ALLOWED_ORIGINS` e em `FRONTEND_URL`.

## Estrutura

```
src/
├── routes/        # páginas (TanStack Router, uma rota por arquivo)
├── components/    # layout (app-shell), caixas de entrada, termos de uso e componentes de UI
├── lib/api/       # cliente HTTP (token, renovação, erros) e endpoints da API
├── lib/estagio.ts # regras de apresentação do processo de estágio (com testes)
└── store/         # sessão do usuário (Zustand)
e2e/               # testes de ponta a ponta (Playwright)
```

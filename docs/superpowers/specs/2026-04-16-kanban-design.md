# Kanban Pessoal — Design

**Data:** 2026-04-16
**Status:** Aprovado para planejamento
**Deploy target:** GitHub Pages (static export)

## Objetivo

Aplicação Kanban single-user, sem autenticação, com persistência local. Deploy rápido na Vercel.

## Escopo

### In-scope (MVP)
- 3 colunas fixas: To Do / Doing / Done
- Criar, editar (inline), deletar cards
- Drag-and-drop entre colunas e reordenar dentro da coluna
- Persistência em `localStorage`
- Contador de cards por coluna

### Out-of-scope
- Autenticação / multi-usuário
- Sync em tempo real
- Labels, datas, anexos, descrição rica
- Múltiplos boards
- Backend / banco de dados

## Stack

| Camada | Escolha | Motivo |
|--------|---------|--------|
| Framework | Next.js 16 (App Router) | Padrão Vercel, zero-config |
| Bundler | Turbopack | Default no Next 16 |
| Linguagem | TypeScript | Type-safety pro modelo |
| Estilo | Tailwind v4 | Velocidade de iteração |
| UI primitives | shadcn/ui | Botões, inputs acessíveis |
| Drag-and-drop | @dnd-kit/core + @dnd-kit/sortable | Acessível (teclado), performático, mantido |
| Animações | framer-motion (v12) | Layout animations, gesture, spring physics |
| Storage | `localStorage` via hook custom | Sem backend |
| Deploy | GitHub Pages + GitHub Actions | Free, simples, auto-deploy no push |

## Design Visual

### Paleta (teal)
Construída sobre o teal do Tailwind com acentos personalizados. Modo único (claro com profundidade) para o MVP.

| Token | Valor | Uso |
|-------|-------|-----|
| `--bg` | `teal-50` (#f0fdfa) | Fundo da página |
| `--surface` | `white` | Fundo das colunas |
| `--surface-alt` | `teal-100/60` | Hover de coluna, drop-zone idle |
| `--accent` | `teal-600` (#0d9488) | Botões primários, foco, highlights |
| `--accent-hover` | `teal-700` (#0f766e) | Hover de botões |
| `--accent-soft` | `teal-500/15` | Drop-zone ativo (overlay) |
| `--border` | `teal-200` | Bordas de card/coluna |
| `--text` | `slate-900` | Texto principal |
| `--text-muted` | `slate-500` | Contadores, placeholders |
| `--shadow-card` | `shadow-teal-900/5` | Elevação sutil |

Gradiente de fundo opcional: `bg-gradient-to-br from-teal-50 via-white to-teal-100` para dar profundidade.

Tipografia: Inter (Google Fonts via `next/font`), pesos 400/500/600.
Border-radius consistente: `rounded-xl` (cards), `rounded-2xl` (colunas).

### Animações

Baseadas em **framer-motion** + transições CSS Tailwind. Todas respeitam `prefers-reduced-motion` (desativadas via `useReducedMotion()`).

| Evento | Animação | Detalhes |
|--------|----------|----------|
| Board mount | Stagger fade-in das colunas | `delay` incremental 80ms, `y: 12 → 0`, spring |
| Card mount (novo) | Scale + fade-in | `scale: 0.9 → 1`, `opacity: 0 → 1`, 220ms |
| Card delete | Scale + fade-out | `scale: 1 → 0.85`, `opacity: 1 → 0`, height collapse via `AnimatePresence` |
| Card drag start | Lift + tilt sutil | `scale: 1.03`, `rotate: 2deg`, `shadow-xl`, 150ms |
| Card drag over column | Drop-zone glow | Coluna destino recebe `ring-2 ring-teal-400` + `bg-teal-500/5`, 180ms |
| Card drop | Spring snap | `@dnd-kit` + framer `layout` prop → FLIP animation natural |
| Card reorder | Layout animation | `<motion.div layout>` em cada card → cards vizinhos deslizam suavemente |
| Botão primário hover | Scale + brightness | `scale: 1.02`, leve glow teal, 120ms |
| Botão primário press | Scale down | `scale: 0.97`, 80ms |
| Edição inline (card) | Border pulse | `ring-2 ring-teal-400` com fade-in, autofocus |
| Adicionar card (form) | Slide-down expand | `height: 0 → auto`, `opacity`, 200ms ease-out |
| Contador de coluna | Tick flip | Número atualiza com mini bounce (`scale 1.2 → 1`), 180ms |
| Hover no card | Lift | `y: -2`, `shadow-md`, 150ms |
| Fundo | Gradiente estático | Sem animação (mantém foco nos cards) |

**Princípios:**
- Duração curta (80–250ms) — nada lento
- Easing: `spring` (framer padrão) para interação; `ease-out` para entradas
- Respeitar `prefers-reduced-motion` → cortar para fade simples ou nenhuma animação

## Arquitetura

SPA renderizada client-side em uma única rota (`/`). Todo o estado vive em React + espelhado em `localStorage`.

```
app/
  layout.tsx              → root layout, fonts, globals.css
  page.tsx                → renderiza <KanbanBoard />
components/
  kanban-board.tsx        → container, owns state, DndContext
  column.tsx              → header + lista de cards + botão "add"
  card.tsx                → conteúdo editável + delete, sortable
hooks/
  use-kanban-storage.ts   → sync state ↔ localStorage (debounced)
lib/
  kanban-types.ts         → types Card, Column, BoardState
  kanban-seed.ts          → estado inicial (3 colunas vazias)
```

## Modelo de Dados

Estado normalizado para evitar mutações aninhadas durante drag.

```ts
type Card = {
  id: string          // crypto.randomUUID()
  content: string
}

type Column = {
  id: string          // 'todo' | 'doing' | 'done'
  title: string
  cardIds: string[]   // ordem dentro da coluna
}

type BoardState = {
  columns: Record<string, Column>
  cards: Record<string, Card>
  columnOrder: string[]   // ['todo', 'doing', 'done']
}
```

**Chave de localStorage:** `kanban-state-v1` (versionada para futuras migrações).

## Fluxos Principais

### 1. Carregamento inicial
1. Mount → `useKanbanStorage` lê `localStorage`
2. Se existe → hidrata state
3. Se não existe → usa `kanbanSeed` (3 colunas vazias)
4. Render

### 2. Adicionar card
1. Click "+ adicionar card" na coluna → input aparece
2. Submit (Enter ou click "salvar") → cria `Card` com UUID, adiciona em `cards`, push id em `column.cardIds`
3. Persiste

### 3. Editar card
1. Click no texto → vira textarea
2. Blur ou Enter → salva `content`, persiste
3. Esc → cancela

### 4. Deletar card
1. Hover card → botão X aparece
2. Click → remove de `cards` e do `cardIds` da coluna
3. Persiste

### 5. Drag-and-drop
- `DndContext` no `<KanbanBoard>`
- Cada coluna é um `SortableContext`
- `onDragEnd`:
  - Mesmo container → reordena `cardIds`
  - Container diferente → remove do origem, insere no destino na posição correta
- Persiste após cada drag bem-sucedido

### 6. Persistência
- Debounce de 200ms para evitar gravar a cada keystroke durante edição
- Try/catch ao gravar (localStorage pode estar cheio ou bloqueado)
- Em SSR/hydration: render condicional após mount para evitar mismatch

## Tratamento de Erros

| Cenário | Comportamento |
|---------|---------------|
| `localStorage` indisponível (modo privado) | App funciona, sem persistência. Sem warning intrusivo. |
| JSON corrompido no `localStorage` | Reseta para o seed. Console warn. |
| Drag para posição inválida | `onDragEnd` ignora silenciosamente |
| Card vazio ao salvar | Não cria/salva; mantém em modo edição |

## Acessibilidade

- `@dnd-kit` provê drag por teclado (Space para pegar, setas para mover, Space para soltar)
- Botões com `aria-label` descritivos
- Foco visível em todos os interativos
- Contraste WCAG AA mínimo

## Deploy (GitHub Pages)

Build como site estático via `next build` com `output: 'export'` → pasta `out/`.

**Config (`next.config.ts`):**
- `output: 'export'`
- `basePath: '/aula-kanban'` (match com nome do repo)
- `images: { unoptimized: true }` (sem Image Optimization em static export)
- `trailingSlash: true` (para compatibilidade com GH Pages)

**Workflow (`.github/workflows/deploy.yml`):**
- Trigger: push em `main`
- Steps: checkout → setup-node 22 → `pnpm install` → `pnpm build` → `actions/upload-pages-artifact` (pasta `out/`) → `actions/deploy-pages`
- Permissions: `pages: write`, `id-token: write`

URL final: `https://<user>.github.io/aula-kanban/`

Sem variáveis de ambiente. Sem backend.

## Testes

Escopo enxuto pro MVP — testes manuais cobrem:
- Adicionar/editar/deletar card em cada coluna
- Drag entre todas as combinações de colunas
- Reordenar dentro da mesma coluna
- Reload da página → estado persiste
- Modo privado (localStorage off) → app não quebra

Sem suíte automatizada no MVP. Adicionar Vitest + Testing Library quando houver lógica não-trivial.

## Decisões Arquiteturais

- **Por que estado normalizado?** Mover cards entre colunas vira O(1) ao invés de splice em arrays aninhados. Padrão recomendado pelo @dnd-kit.
- **Por que colunas fixas?** Escopo MVP. Adicionar/renomear coluna fica para v2.
- **Por que client-only sem RSC fetch?** Não há dados de servidor. Render no cliente evita complexidade desnecessária.
- **Por que `kanban-state-v1` versionado?** Permite migration futura sem perder dados do usuário.
- **Por que framer-motion e não só CSS?** Layout animations (`layout` prop) fazem os cards vizinhos deslizarem suavemente em reorder/delete — impossível com CSS puro. `AnimatePresence` lida com exit animations de cards removidos.
- **Por que teal?** Cor pedida pelo usuário. Funciona bem como acento único: conotação de foco/produtividade, bom contraste AA com slate-900 (texto).

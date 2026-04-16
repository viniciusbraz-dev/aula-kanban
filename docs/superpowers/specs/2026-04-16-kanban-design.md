# Kanban Pessoal — Design

**Data:** 2026-04-16
**Status:** Aprovado para planejamento
**Deploy target:** Vercel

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
| Storage | `localStorage` via hook custom | Sem backend |
| Deploy | `vercel deploy` | CLI direto |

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

## Deploy (Vercel)

1. `vercel link` (criar projeto novo)
2. `vercel deploy` (preview) — verificar funcionamento
3. `vercel deploy --prod` (produção)

Sem variáveis de ambiente. Sem integrações de Marketplace. Build padrão Next.js.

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

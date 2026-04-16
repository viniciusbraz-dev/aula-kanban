import type { BoardState } from "./kanban-types";

export const STORAGE_KEY = "kanban-state-v1";

export const kanbanSeed: BoardState = {
  columnOrder: ["todo", "doing", "done"],
  columns: {
    todo: {
      id: "todo",
      title: "A fazer",
      cardIds: ["seed-1", "seed-2"],
    },
    doing: {
      id: "doing",
      title: "Em progresso",
      cardIds: ["seed-3"],
    },
    done: {
      id: "done",
      title: "Feito",
      cardIds: ["seed-4"],
    },
  },
  cards: {
    "seed-1": { id: "seed-1", content: "Escrever o spec do Kanban" },
    "seed-2": { id: "seed-2", content: "Escolher paleta de cores (teal!)" },
    "seed-3": { id: "seed-3", content: "Implementar drag-and-drop" },
    "seed-4": { id: "seed-4", content: "Criar projeto Next.js" },
  },
};

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

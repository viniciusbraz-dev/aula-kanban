"use client";

import { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { AnimatePresence, motion } from "framer-motion";
import { Column } from "./column";
import { Card as CardView } from "./card";
import { useKanbanStorage } from "@/hooks/use-kanban-storage";
import { createId } from "@/lib/kanban-seed";
import type { BoardState, ColumnId } from "@/lib/kanban-types";

function findColumnOfCard(state: BoardState, cardId: string): ColumnId | null {
  for (const col of Object.values(state.columns)) {
    if (col.cardIds.includes(cardId)) return col.id;
  }
  return null;
}

export function KanbanBoard() {
  const { state, setState, hydrated } = useKanbanStorage();
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const addCard = useCallback(
    (columnId: ColumnId, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const id = createId();
      setState((prev) => ({
        ...prev,
        cards: { ...prev.cards, [id]: { id, content: trimmed } },
        columns: {
          ...prev.columns,
          [columnId]: {
            ...prev.columns[columnId],
            cardIds: [...prev.columns[columnId].cardIds, id],
          },
        },
      }));
    },
    [setState]
  );

  const updateCard = useCallback(
    (cardId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        cards: {
          ...prev.cards,
          [cardId]: { ...prev.cards[cardId], content: trimmed },
        },
      }));
    },
    [setState]
  );

  const deleteCard = useCallback(
    (cardId: string) => {
      setState((prev) => {
        const colId = findColumnOfCard(prev, cardId);
        if (!colId) return prev;
        const { [cardId]: _removed, ...restCards } = prev.cards;
        return {
          ...prev,
          cards: restCards,
          columns: {
            ...prev.columns,
            [colId]: {
              ...prev.columns[colId],
              cardIds: prev.columns[colId].cardIds.filter((id) => id !== cardId),
            },
          },
        };
      });
    },
    [setState]
  );

  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveCardId(String(event.active.id));
  }, []);

  const handleDragOver = useCallback(
    (event: DragOverEvent) => {
      const { active, over } = event;
      if (!over) return;
      const activeId = String(active.id);
      const overId = String(over.id);
      if (activeId === overId) return;

      setState((prev) => {
        const fromCol = findColumnOfCard(prev, activeId);
        if (!fromCol) return prev;

        // "over" can be a card id or a column id
        let toCol: ColumnId | null = null;
        if (prev.columns[overId]) toCol = overId;
        else toCol = findColumnOfCard(prev, overId);
        if (!toCol || fromCol === toCol) return prev;

        const fromIds = prev.columns[fromCol].cardIds.filter((id) => id !== activeId);
        const toIds = [...prev.columns[toCol].cardIds];
        const overIndex = toIds.indexOf(overId);
        const insertAt = overIndex >= 0 ? overIndex : toIds.length;
        toIds.splice(insertAt, 0, activeId);

        return {
          ...prev,
          columns: {
            ...prev.columns,
            [fromCol]: { ...prev.columns[fromCol], cardIds: fromIds },
            [toCol]: { ...prev.columns[toCol], cardIds: toIds },
          },
        };
      });
    },
    [setState]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveCardId(null);
      if (!over) return;
      const activeId = String(active.id);
      const overId = String(over.id);
      if (activeId === overId) return;

      setState((prev) => {
        const fromCol = findColumnOfCard(prev, activeId);
        if (!fromCol) return prev;

        // If hovering a column directly, already handled by dragOver; here we reorder within.
        if (prev.columns[overId]) return prev;

        const toCol = findColumnOfCard(prev, overId);
        if (!toCol || fromCol !== toCol) return prev;

        const ids = [...prev.columns[fromCol].cardIds];
        const oldIndex = ids.indexOf(activeId);
        const newIndex = ids.indexOf(overId);
        if (oldIndex < 0 || newIndex < 0) return prev;
        ids.splice(oldIndex, 1);
        ids.splice(newIndex, 0, activeId);

        return {
          ...prev,
          columns: {
            ...prev.columns,
            [fromCol]: { ...prev.columns[fromCol], cardIds: ids },
          },
        };
      });
    },
    [setState]
  );

  const activeCard = useMemo(
    () => (activeCardId ? state.cards[activeCardId] : null),
    [activeCardId, state.cards]
  );

  if (!hydrated) {
    return (
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[420px] animate-pulse rounded-2xl bg-white/50 ring-1 ring-teal-200/60"
          />
        ))}
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveCardId(null)}
    >
      <motion.div
        className="grid grid-cols-1 gap-6 md:grid-cols-3"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.08 } },
        }}
      >
        <AnimatePresence>
          {state.columnOrder.map((colId) => {
            const col = state.columns[colId];
            const cards = col.cardIds
              .map((id) => state.cards[id])
              .filter(Boolean);
            return (
              <motion.div
                key={col.id}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  show: {
                    opacity: 1,
                    y: 0,
                    transition: { type: "spring", stiffness: 260, damping: 26 },
                  },
                }}
              >
                <Column
                  column={col}
                  cards={cards}
                  onAdd={(content) => addCard(col.id, content)}
                  onUpdateCard={updateCard}
                  onDeleteCard={deleteCard}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
        {activeCard ? (
          <div className="rotate-2 scale-[1.03]">
            <CardView
              card={activeCard}
              onUpdate={() => {}}
              onDelete={() => {}}
              overlay
            />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { Card as CardType, Column as ColumnType } from "@/lib/kanban-types";
import { Card as CardView } from "./card";

interface ColumnProps {
  column: ColumnType;
  cards: CardType[];
  onAdd: (content: string) => void;
  onUpdateCard: (cardId: string, content: string) => void;
  onDeleteCard: (cardId: string) => void;
}

export function Column({ column, cards, onAdd, onUpdateCard, onDeleteCard }: ColumnProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const { setNodeRef, isOver } = useDroppable({ id: column.id });

  const submit = () => {
    if (draft.trim()) {
      onAdd(draft);
      setDraft("");
      setAdding(false);
    }
  };

  return (
    <section
      ref={setNodeRef}
      className={[
        "flex h-full min-h-[420px] flex-col rounded-2xl bg-white/80 p-4 ring-1 ring-inset backdrop-blur-sm transition-all duration-200",
        isOver
          ? "bg-teal-50/90 ring-2 ring-teal-400 shadow-[0_10px_30px_-10px_rgba(13,148,136,0.35)]"
          : "ring-teal-200/70 shadow-[0_1px_2px_0_rgba(15,118,110,0.04)]",
      ].join(" ")}
    >
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-teal-500" />
          <h2 className="text-sm font-semibold tracking-tight text-slate-800">
            {column.title}
          </h2>
        </div>
        <motion.span
          key={cards.length}
          initial={{ scale: 1.25, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className="rounded-full bg-teal-500/10 px-2 py-0.5 text-xs font-medium text-teal-700 ring-1 ring-inset ring-teal-500/15"
        >
          {cards.length}
        </motion.span>
      </header>

      <div className="column-scroll flex-1 space-y-2 overflow-y-auto pr-1">
        <SortableContext items={cards.map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <AnimatePresence mode="popLayout">
            {cards.map((card) => (
              <CardView
                key={card.id}
                card={card}
                onUpdate={onUpdateCard}
                onDelete={onDeleteCard}
              />
            ))}
          </AnimatePresence>
        </SortableContext>

        {cards.length === 0 && !adding && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex h-24 items-center justify-center rounded-xl border border-dashed border-teal-300/60 text-xs text-slate-400"
          >
            Arraste cards pra cá
          </motion.div>
        )}
      </div>

      <div className="mt-3">
        <AnimatePresence initial={false} mode="wait">
          {adding ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <textarea
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  } else if (e.key === "Escape") {
                    setDraft("");
                    setAdding(false);
                  }
                }}
                placeholder="Digite e pressione Enter"
                rows={2}
                className="w-full resize-none rounded-xl border border-teal-200 bg-white p-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              <div className="mt-2 flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={submit}
                  className="flex-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-teal-700"
                >
                  Adicionar
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setDraft("");
                    setAdding(false);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  Cancelar
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <motion.button
              key="add"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setAdding(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-teal-300/70 bg-transparent py-2 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50/80 hover:text-teal-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar card
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

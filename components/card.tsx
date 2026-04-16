"use client";

import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { Trash2, GripVertical } from "lucide-react";
import type { Card as CardType } from "@/lib/kanban-types";

interface CardProps {
  card: CardType;
  onUpdate: (id: string, content: string) => void;
  onDelete: (id: string) => void;
  overlay?: boolean;
}

export function Card({ card, onUpdate, onDelete, overlay = false }: CardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id, disabled: overlay });

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(card.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft(card.content);
    } else if (trimmed !== card.content) {
      onUpdate(card.id, trimmed);
    }
    setEditing(false);
  };

  const style = overlay
    ? undefined
    : {
        transform: CSS.Transform.toString(transform),
        transition,
      };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout={!overlay}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: isDragging ? 0.35 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85, height: 0, marginTop: 0, marginBottom: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      whileHover={!editing && !overlay ? { y: -2 } : undefined}
      className={[
        "group relative rounded-xl border border-teal-200/70 bg-white p-3 text-sm text-slate-800",
        overlay
          ? "shadow-[0_20px_25px_-5px_rgba(15,118,110,0.18),0_8px_10px_-6px_rgba(15,118,110,0.12)]"
          : "shadow-[0_1px_2px_0_rgba(15,118,110,0.05)] hover:shadow-[0_4px_6px_-1px_rgba(15,118,110,0.1),0_2px_4px_-2px_rgba(15,118,110,0.08)]",
        "transition-shadow duration-200",
      ].join(" ")}
    >
      <div className="flex items-start gap-2">
        {!overlay && (
          <button
            type="button"
            aria-label="Arrastar card"
            className="mt-0.5 cursor-grab touch-none rounded text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 focus:outline-none active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0 flex-1">
          {editing ? (
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  commit();
                } else if (e.key === "Escape") {
                  setDraft(card.content);
                  setEditing(false);
                }
              }}
              rows={Math.max(1, draft.split("\n").length)}
              className="w-full resize-none rounded-md bg-teal-50/60 p-1 text-sm leading-snug text-slate-800 ring-2 ring-teal-400 focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => !overlay && setEditing(true)}
              className="w-full cursor-text whitespace-pre-wrap break-words text-left leading-snug"
            >
              {card.content}
            </button>
          )}
        </div>

        {!overlay && !editing && (
          <button
            type="button"
            onClick={() => onDelete(card.id)}
            aria-label="Deletar card"
            className="rounded-md p-1 text-slate-300 opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100 focus:opacity-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </motion.div>
  );
}

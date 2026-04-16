export type CardId = string;
export type ColumnId = string;

export interface Card {
  id: CardId;
  content: string;
}

export interface Column {
  id: ColumnId;
  title: string;
  cardIds: CardId[];
}

export interface BoardState {
  columns: Record<ColumnId, Column>;
  cards: Record<CardId, Card>;
  columnOrder: ColumnId[];
}

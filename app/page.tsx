import { KanbanBoard } from "@/components/kanban-board";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-8 md:px-12 lg:px-16">
      <header className="mx-auto mb-10 flex max-w-6xl items-end justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-700 ring-1 ring-inset ring-teal-500/20">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-teal-500" />
            Kanban pessoal
          </div>
          <h1 className="bg-gradient-to-br from-teal-700 via-teal-600 to-teal-500 bg-clip-text text-4xl font-semibold tracking-tight text-transparent sm:text-5xl">
            Seu quadro
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-500">
            Arraste cards entre colunas. Tudo fica salvo no seu navegador.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl">
        <KanbanBoard />
      </div>
    </main>
  );
}

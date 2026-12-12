import { useEffect, useState } from "react";
import { confirmAction } from "../../confirmAction";
import { createPortal } from "react-dom";
import { RotateCcw, Trash2, X } from "lucide-react";

const UNDO_MS = 8000;

interface Props {
  year: number;
  /** Quantas disciplinas têm alguma nota lançada; com zero o botão fica desativado. */
  filled: number;
  /** Apaga as notas e devolve a função que as restaura. */
  onClear: () => () => void;
}

/** "Limpar notas": confirma antes de apagar e deixa desfazer por alguns segundos. */
export function ClearGrades({ year, filled, onClear }: Props) {
  const [undo, setUndo] = useState<(() => void) | null>(null);
  // O aviso de "Desfazer" some sozinho depois de alguns segundos.
  useEffect(() => {
    if (!undo) return;
    const t = window.setTimeout(() => setUndo(null), UNDO_MS);
    return () => window.clearTimeout(t);
  }, [undo]);

  async function clear() {
    if (!await confirmAction({
      title: `Limpar as notas do ${year}º ano?`,
      description: `As notas de ${filled} ${filled === 1 ? "disciplina" : "disciplinas"}, inclusive as de recuperação, serão apagadas. Os pesos da N1 e da N2 serão mantidos.`,
      confirmLabel: 'Limpar notas', danger: true,
    })) return;
    const restore = onClear();
    setUndo(() => restore);
  }

  return (
    <>
      <button
        onClick={() => void clear()}
        disabled={filled === 0}
        title={filled === 0 ? "Nenhuma nota lançada" : undefined}
        className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm sm:mr-3 sm:w-auto sm:px-3.5 font-medium text-muted outline-none transition-[border-color,background-color,color,transform] duration-200 hover:border-chip-red-ink/30 hover:bg-chip-red/50 hover:text-chip-red-ink active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-50"
      >
        <Trash2 size={16} aria-hidden />
        {/* No celular fica só a lixeira; o nome continua para leitor de tela. */}
        <span className="sr-only sm:not-sr-only">Limpar notas</span>
      </button>

      {undo &&
        createPortal(
          <div
            role="status"
            className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-md animate-fade-up items-center gap-3 rounded-xl bg-ink py-2 pr-2 pl-4 text-sm text-page shadow-lift"
          >
            <span className="flex-1">Notas apagadas.</span>
            <button
              onClick={() => {
                undo();
                setUndo(null);
              }}
              className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-semibold text-page outline-none transition-colors hover:bg-page/15 focus-visible:ring-2 focus-visible:ring-page"
            >
              <RotateCcw size={15} aria-hidden /> Desfazer
            </button>
            <button
              onClick={() => setUndo(null)}
              aria-label="Fechar aviso"
              className="grid size-9 cursor-pointer place-items-center rounded-lg text-page/70 outline-none transition-colors hover:bg-page/15 hover:text-page focus-visible:ring-2 focus-visible:ring-page"
            >
              <X size={16} aria-hidden />
            </button>
          </div>,
          document.body,
        )}
    </>
  );
}

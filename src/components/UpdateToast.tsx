import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Download, Loader2, X } from "lucide-react";

export interface UpdateToastState {
  visible: boolean;
  phase: "searching" | "downloading" | "up-to-date" | "available" | "error";
  message: string;
  progress?: number;
}

interface UpdateToastProps {
  state: UpdateToastState;
  onClose: () => void;
  onAction?: () => void;
}

export function UpdateToast({ state, onClose, onAction }: UpdateToastProps) {
  const borderClass =
    state.phase === "error"
      ? "border-red-700"
      : state.phase === "up-to-date"
      ? "border-emerald-700"
      : "border-violet-700";

  return (
    <AnimatePresence>
      {state.visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.16 }}
          className={`fixed bottom-12 right-4 z-[190] w-80 bg-[#111115] border ${borderClass} rounded-xl p-3.5 flex flex-col gap-2 pointer-events-auto`}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {state.phase === "searching" && (
                <Loader2 size={16} className="text-violet-400 animate-spin shrink-0" />
              )}
              {state.phase === "downloading" && (
                <Download size={16} className="text-violet-400 animate-pulse shrink-0" />
              )}
              {state.phase === "up-to-date" && (
                <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
              )}
              {state.phase === "available" && (
                <Download size={16} className="text-sky-400 shrink-0" />
              )}
              {state.phase === "error" && (
                <AlertCircle size={16} className="text-red-400 shrink-0" />
              )}

              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-zinc-100 leading-snug">
                  {state.message}
                </span>
                {state.phase === "available" && onAction && (
            <button
              onClick={onAction}
              className="vp-btn vp-btn-primary w-full py-1.5 text-xs"
            >
              Actualizar ahora
            </button>
          )}

          {state.phase === "downloading" && typeof state.progress === "number" && (
                  <span className="text-[11px] font-mono text-violet-300 tabular-nums mt-0.5">
                    {state.progress.toFixed(0)}% descargado
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={onClose}
              className="text-zinc-400 hover:text-white p-1 rounded-md hover:bg-[#18181d] shrink-0 cursor-pointer"
              title="Cerrar"
            >
              <X size={14} />
            </button>
          </div>

          {state.phase === "available" && onAction && (
            <button
              onClick={onAction}
              className="vp-btn vp-btn-primary w-full py-1.5 text-xs"
            >
              Actualizar ahora
            </button>
          )}

          {state.phase === "downloading" && typeof state.progress === "number" && (
            <div className="h-1.5 w-full bg-[#09090b] rounded-full overflow-hidden border border-[#27272f]">
              <div
                className="h-full bg-violet-600 transition-all duration-150"
                style={{ width: `${Math.min(100, Math.max(0, state.progress))}%` }}
              />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { AnimatePresence, motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { Clock, Folder, Globe, Trash2, X } from "lucide-react";
import { DownloadHistoryItem } from "../types";

interface HistoryModalProps {
  open: boolean;
  onClose: () => void;
  history: DownloadHistoryItem[];
  onClearHistory: () => void;
}

export function HistoryModal({ open, onClose, history, onClearHistory }: HistoryModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 z-[100] bg-black/75 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="bg-[#111115] border border-[#27272f] rounded-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#27272f] bg-[#18181d]">
              <h2 className="font-semibold text-base flex items-center gap-2 text-zinc-100">
                <Clock size={18} className="text-violet-400" /> Historial de Descargas
              </h2>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <button
                    onClick={onClearHistory}
                    className="vp-btn text-xs text-red-300 px-3 py-1.5 bg-red-950 hover:bg-red-900 border border-red-800"
                    title="Vaciar todo el historial"
                  >
                    <Trash2 size={13} /> Limpiar Historial
                  </button>
                )}
                <button
                  onClick={onClose}
                  className="vp-btn vp-btn-secondary p-1.5 rounded-lg text-zinc-400 hover:text-white"
                  title="Cerrar"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 flex-1">
              {history.length === 0 ? (
                <p className="text-zinc-500 text-center py-8 text-sm">No hay descargas recientes.</p>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {[...history].reverse().map((item, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-2 p-3.5 bg-[#09090b] rounded-xl border border-[#27272f] hover:border-[#3b3b47] transition-colors w-full min-w-0 overflow-hidden box-border"
                    >
                      <h4
                        className="font-semibold text-sm text-zinc-100 leading-snug w-full min-w-0 select-text"
                        style={{ wordBreak: "break-all", overflowWrap: "anywhere" }}
                      >
                        {item.title || "Video sin título"}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-zinc-400 w-full min-w-0">
                        <Globe size={13} className="text-violet-400 shrink-0" />
                        <span
                          className="font-mono text-xs text-zinc-400 select-text line-clamp-2 w-full min-w-0"
                          style={{ wordBreak: "break-all", overflowWrap: "anywhere" }}
                        >
                          {item.url || "URL desconocida"}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-zinc-500 mt-1 border-t border-[#18181d] pt-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-violet-300 font-semibold">
                            {item.format?.toUpperCase()}
                          </span>
                          <span className="bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-sky-300">
                            {item.quality}
                          </span>
                          {item.size && item.size !== "Completado" && item.size !== "0 MB" && (
                            <span className="bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-emerald-400 font-mono font-semibold">
                              {item.size}
                            </span>
                          )}
                          <span className="bg-[#18181d] px-2 py-0.5 rounded text-zinc-400">
                            {new Date(item.date).toLocaleString()}
                          </span>
                        </div>
                        {item.destFolder && (
                          <button
                            onClick={() => {
                              invoke("open_folder", { path: item.destFolder }).catch(() => {
                                openUrl(`file://${item.destFolder}`).catch(() => {});
                              });
                            }}
                            className="vp-btn vp-btn-secondary text-[11px] px-2.5 py-1"
                            title="Abrir carpeta donde se guardó"
                          >
                            <Folder size={12} className="text-emerald-400" /> Abrir Carpeta
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { CheckCircle2, Folder } from "lucide-react";
import { DownloadHistoryItem } from "../types";

interface LastDownloadCardProps {
  lastDownload: DownloadHistoryItem;
}

export function LastDownloadCard({ lastDownload }: LastDownloadCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between p-3 bg-[#111115] border border-emerald-800 rounded-2xl hover:border-emerald-600 transition-colors w-full min-w-0"
    >
      <div className="flex items-center gap-3 overflow-hidden pr-2 min-w-0 flex-1">
        <div className="w-9 h-9 rounded-xl bg-emerald-950 border border-emerald-800 flex items-center justify-center shrink-0">
          <CheckCircle2 size={18} className="text-emerald-400" />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              Último video descargado
            </span>
            {lastDownload.size && lastDownload.size !== "0 MB" && lastDownload.size !== "Completado" && (
              <span className="text-[11px] font-mono bg-[#18181d] text-violet-300 px-1.5 py-0.5 rounded font-semibold border border-[#27272f] tabular-nums">
                {lastDownload.size}
              </span>
            )}
            <span className="bg-[#18181d] px-1.5 py-0.5 rounded text-zinc-300 text-[10px] font-mono font-semibold border border-[#27272f]">
              {lastDownload.format?.toUpperCase()}
            </span>
            {lastDownload.quality && (
              <span className="bg-[#18181d] px-1.5 py-0.5 rounded text-sky-300 text-[10px] font-mono border border-[#27272f]">
                {lastDownload.quality}
              </span>
            )}
          </div>

          <span
            className="text-xs md:text-sm font-semibold text-zinc-100 truncate mt-0.5 select-text"
            title={lastDownload.title}
          >
            {lastDownload.title}
          </span>

          <span
            className="text-[11px] font-mono text-zinc-500 truncate mt-0.5"
            title={lastDownload.url}
          >
            {lastDownload.url}
          </span>
        </div>
      </div>

      <button
        onClick={() => {
          if (lastDownload.destFolder) {
            invoke("open_folder", { path: lastDownload.destFolder }).catch(() => {
              openUrl(`file://${lastDownload.destFolder}`).catch(() => {});
            });
          }
        }}
        className="vp-btn vp-btn-secondary px-3 py-1.5 text-xs shrink-0 ml-2"
        title="Abrir carpeta de destino"
      >
        <Folder size={14} className="text-emerald-400" /> Abrir Carpeta
      </button>
    </motion.div>
  );
}

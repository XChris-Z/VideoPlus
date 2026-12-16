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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between p-3 bg-[#121216] border border-[#164E3B] rounded-[14px] hover:border-[#10B981] transition-colors w-full min-w-0 gap-2.5"
    >
      <div className="flex items-center gap-2.5 overflow-hidden min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg bg-[#0D261F] border border-[#164E3B] flex items-center justify-center shrink-0">
          <CheckCircle2 size={16} className="text-[#10B981]" />
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold text-[#10B981] uppercase tracking-wider">
              Último descargado
            </span>
            {lastDownload.size && lastDownload.size !== "0 MB" && lastDownload.size !== "Completado" && (
              <span className="text-[10px] font-mono bg-[#18181F] text-[#A855F7] px-1.5 py-0.5 rounded font-semibold border border-[#272732] tabular-nums">
                {lastDownload.size}
              </span>
            )}
          </div>

          <span
            className="text-xs font-semibold text-white truncate mt-0.5 select-text"
            title={lastDownload.title}
          >
            {lastDownload.title}
          </span>

          <span
            className="text-[10px] font-mono text-[#A1A1AA] truncate"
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
        className="vp-btn vp-btn-secondary px-2.5 py-1.5 text-[11px] shrink-0"
        title="Abrir carpeta de destino"
      >
        <Folder size={13} className="text-[#10B981]" /> Abrir
      </button>
    </motion.div>
  );
}

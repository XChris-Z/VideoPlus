import { motion } from "framer-motion";
import { AlertCircle, HardDrive, ListVideo, X } from "lucide-react";
import { DownloadStats } from "../types";
import { PlatformTheme } from "../utils/platform";

interface ActiveDownloadPanelProps {
  downloading: boolean;
  downloadError: string;
  progress: number;
  stats: DownloadStats;
  title: string;
  playlist: boolean;
  currentItem: string | null;
  totalItems: string | null;
  currentItemTitle: string | null;
  platform: PlatformTheme;
  onCancel: () => void;
}

function getPhaseLabel(status: string): { label: string; badgeClass: string } {
  const lower = (status || "").toLowerCase();
  if (lower.includes("cancelado")) {
    return {
      label: "Cancelado",
      badgeClass: "bg-[#261013] text-[#EF4444] border-[#7F1D1D]",
    };
  }
  if (lower.includes("completado") || lower.includes("ya descargado")) {
    return {
      label: "Completado",
      badgeClass: "bg-[#0D261F] text-[#10B981] border-[#164E3B]",
    };
  }
  if (lower.includes("fusionando") || lower.includes("ffmpeg")) {
    return {
      label: "Fusionando con FFmpeg",
      badgeClass: "bg-[#1E1033] text-[#A855F7] border-[#8B2CF5]",
    };
  }
  if (lower.includes("analizando") || lower.includes("extrayendo")) {
    return {
      label: "Analizando",
      badgeClass: "bg-[#0B2233] text-[#0EA5E9] border-[#164E63]",
    };
  }
  return {
    label: "Descargando",
    badgeClass: "bg-[#1E1033] text-[#A855F7] border-[#8B2CF5]",
  };
}

export function ActiveDownloadPanel({
  downloading,
  downloadError,
  progress,
  stats,
  title,
  playlist,
  currentItem,
  totalItems,
  currentItemTitle,
  platform,
  onCancel,
}: ActiveDownloadPanelProps) {
  const phase = getPhaseLabel(stats.status);
  const displayTitle = playlist && currentItemTitle ? currentItemTitle : title;
  const hasSize = Boolean(stats.size && stats.size !== "0 MB" && stats.size !== "Completado");
  const sizeText =
    stats.downloaded && hasSize
      ? `${stats.downloaded} / ${stats.size}`
      : hasSize
      ? stats.size
      : "Calculando...";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.16 }}
      className="vp-card p-3.5 flex flex-col gap-2.5"
    >
      {downloadError ? (
        <div className="bg-[#261013] border border-[#7F1D1D] rounded-xl overflow-hidden">
          <div className="px-3.5 py-2 flex items-center justify-between border-b border-[#7F1D1D]">
            <div className="font-semibold flex items-center gap-2 text-[#EF4444] text-xs">
              <AlertCircle size={15} /> Logs de Error
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(downloadError)}
              className="vp-btn text-[11px] bg-[#7F1D1D] hover:bg-[#991B1B] text-white px-2.5 py-1 border border-[#EF4444]"
            >
              Copiar Logs
            </button>
          </div>
          <div className="p-3 overflow-y-auto max-h-28 font-mono text-xs text-[#FCA5A5] whitespace-pre-wrap break-all">
            {downloadError}
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${phase.badgeClass}`}
                >
                  {phase.label}
                </span>
                {playlist && currentItem && (
                  <span className="text-[11px] font-mono font-semibold text-[#A855F7] bg-[#1E1033] border border-[#8B2CF5] px-2 py-0.5 rounded-md flex items-center gap-1 tabular-nums">
                    <ListVideo size={12} />
                    {totalItems ? `Video ${currentItem} de ${totalItems}` : `Video ${currentItem}`}
                  </span>
                )}
              </div>
              <span
                className="font-semibold text-xs text-white truncate mt-0.5"
                title={displayTitle}
              >
                {displayTitle}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-lg font-extrabold text-white font-mono tabular-nums leading-none">
                {progress > 0 ? `${progress.toFixed(1)}%` : "0.0%"}
              </span>

              {downloading && (
                <button
                  onClick={onCancel}
                  className="vp-btn px-2.5 py-1.5 bg-[#261013] hover:bg-[#3A161A] text-[#EF4444] border border-[#7F1D1D] text-xs shrink-0"
                  title="Cancelar descarga"
                >
                  <X size={14} /> Cancelar
                </button>
              )}
            </div>
          </div>

          <div className="h-2 w-full bg-[#0C0C0F] rounded-full overflow-hidden relative border border-[#272732]">
            {progress === 0 ? (
              <motion.div
                className={`h-full w-1/3 absolute rounded-full ${platform.progressClass}`}
                animate={{ left: ["-30%", "100%"] }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
              />
            ) : (
              <div
                className={`h-full transition-all duration-200 ${
                  progress >= 100 ? "bg-[#10B981]" : platform.progressClass
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            )}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 text-[11px] text-[#A1A1AA] font-mono tabular-nums">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <HardDrive size={12} className="text-[#A855F7]" />
                <span className="text-[#E4E4E7] font-semibold">{sizeText}</span>
              </span>
              <span className="text-[#10B981] font-semibold">
                {stats.speed && stats.speed !== "-" ? stats.speed : "0.0 MB/s"}
              </span>
            </div>
            <span>ETA: {stats.eta && stats.eta !== "--:--" ? stats.eta : "--:--"}</span>
          </div>
        </>
      )}
    </motion.div>
  );
}

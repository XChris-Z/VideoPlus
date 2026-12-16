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
      badgeClass: "bg-red-950 text-red-300 border-red-800",
    };
  }
  if (lower.includes("completado") || lower.includes("ya descargado")) {
    return {
      label: "Completado",
      badgeClass: "bg-emerald-950 text-emerald-300 border-emerald-800",
    };
  }
  if (lower.includes("fusionando") || lower.includes("ffmpeg")) {
    return {
      label: "Fusionando con FFmpeg",
      badgeClass: "bg-amber-950 text-amber-300 border-amber-800",
    };
  }
  if (lower.includes("analizando") || lower.includes("extrayendo")) {
    return {
      label: "Analizando",
      badgeClass: "bg-sky-950 text-sky-300 border-sky-800",
    };
  }
  return {
    label: "Descargando",
    badgeClass: "bg-[#1f1733] text-violet-300 border-violet-700",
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
  const displayTitle = (playlist && currentItemTitle) ? currentItemTitle : title;
  const hasSize = Boolean(stats.size && stats.size !== "0 MB" && stats.size !== "Completado");
  const sizeText =
    stats.downloaded && hasSize
      ? `${stats.downloaded} / ${stats.size}`
      : hasSize
      ? stats.size
      : "Calculando...";

  return (
    <motion.div
      initial={{ opacity: 0, y: -10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.18 }}
      className="flex flex-col gap-3 vp-card p-4"
    >
      {downloadError ? (
        <div className="bg-[#09090b] border border-red-800 rounded-xl overflow-hidden">
          <div className="bg-red-950 px-3.5 py-2 flex items-center justify-between border-b border-red-800">
            <div className="font-semibold flex items-center gap-2 text-red-300 text-xs md:text-sm">
              <AlertCircle size={15} /> Logs de Error
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(downloadError)}
              className="vp-btn text-xs bg-red-900 hover:bg-red-800 text-red-100 px-2.5 py-1 border border-red-700"
            >
              Copiar Logs
            </button>
          </div>
          <div className="p-3 overflow-y-auto max-h-36 font-mono text-xs text-red-300 whitespace-pre-wrap break-all">
            {downloadError}
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${phase.badgeClass}`}
                >
                  {phase.label}
                </span>
                {playlist && currentItem && (
                  <span className="text-[11px] font-mono font-semibold text-violet-300 bg-[#1f1733] border border-violet-700 px-2 py-0.5 rounded-md flex items-center gap-1 tabular-nums">
                    <ListVideo size={12} />
                    {totalItems ? `Video ${currentItem} de ${totalItems}` : `Video ${currentItem}`}
                  </span>
                )}
              </div>
              <span
                className="font-bold text-sm text-zinc-100 truncate mt-0.5"
                title={displayTitle}
              >
                {displayTitle}
              </span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="flex flex-col items-end tabular-nums">
                <span className="text-xl md:text-2xl font-extrabold text-zinc-100 font-mono leading-none">
                  {progress > 0 ? `${progress.toFixed(1)}%` : "0.0%"}
                </span>
                <span className="text-[11px] font-mono text-violet-300 font-semibold mt-1">
                  {sizeText}
                </span>
              </div>

              {downloading && (
                <button
                  onClick={onCancel}
                  className="vp-btn px-3 py-2 bg-red-950 hover:bg-red-900 text-red-200 border border-red-800 text-xs shrink-0"
                  title="Cancelar descarga inmediatamente"
                >
                  <X size={15} /> Cancelar
                </button>
              )}
            </div>
          </div>

          <div className="h-2.5 w-full bg-[#09090b] rounded-full overflow-hidden relative border border-[#27272f]">
            {progress === 0 ? (
              <motion.div
                className={`h-full w-1/3 absolute rounded-full ${platform.progressClass}`}
                animate={{ left: ["-30%", "100%"] }}
                transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
              />
            ) : (
              <div
                className={`h-full transition-all duration-200 ${
                  progress >= 100 ? "bg-emerald-500" : platform.progressClass
                }`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            )}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <HardDrive size={13} className="text-violet-400" />
                <span className="text-zinc-200 font-semibold">{sizeText}</span>
              </span>
              <span className="text-emerald-400 font-semibold">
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

import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Folder, HardDrive, ListVideo, X } from "lucide-react";
import { DownloadHistoryItem, DownloadStats } from "../types";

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
  lastDownload: DownloadHistoryItem | null;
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
  lastDownload,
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

  const isCompleted =
    !downloading &&
    !downloadError &&
    (stats.status === "Completado" || stats.status === "Ya descargado");

  // ESTADO ERROR
  if (downloadError) {
    return (
      <section className="flex-[0.75] min-h-[165px] rounded-[14px] border border-[#7F1D1D] bg-[#261013] px-4 py-3.5 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-[#7F1D1D] pb-2 shrink-0">
          <div className="font-semibold flex items-center gap-2 text-[#EF4444] text-xs">
            <AlertCircle size={15} /> Error en la descarga
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(downloadError)}
            className="vp-btn text-[11px] bg-[#7F1D1D] hover:bg-[#991B1B] text-white px-2.5 py-1 border border-[#EF4444]"
          >
            Copiar Logs
          </button>
        </div>
        <div className="flex-1 min-h-0 p-2.5 bg-[#0C0C0F] border border-[#7F1D1D] rounded-lg overflow-y-auto font-mono text-[11px] text-[#FCA5A5] whitespace-pre-wrap break-all select-text">
          {downloadError}
        </div>
      </section>
    );
  }

  // ESTADO DESCARGANDO
  if (downloading) {
    return (
      <section className="flex-[0.75] min-h-[165px] vp-card px-4 py-3.5 flex flex-col justify-between gap-2.5">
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
            <span className="font-semibold text-xs text-white truncate mt-0.5" title={displayTitle}>
              {displayTitle}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xl font-extrabold text-white font-mono tabular-nums leading-none">
              {progress > 0 ? `${progress.toFixed(1)}%` : "0.0%"}
            </span>
            <button
              onClick={onCancel}
              className="vp-btn px-2.5 py-1.5 bg-[#261013] hover:bg-[#3A161A] text-[#EF4444] border border-[#7F1D1D] text-xs shrink-0"
              title="Cancelar descarga"
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        </div>

        <div className="h-2.5 w-full bg-[#0C0C0F] rounded-full overflow-hidden relative border border-[#272732]">
          {progress === 0 ? (
            <motion.div
              className="h-full w-1/3 absolute rounded-full bg-[#8B2CF5]"
              animate={{ left: ["-30%", "100%"] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
            />
          ) : (
            <div
              className={`h-full transition-all duration-200 ${
                progress >= 100 ? "bg-[#10B981]" : "bg-[#8B2CF5]"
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
      </section>
    );
  }

  // ESTADO COMPLETADO
  if (isCompleted && lastDownload) {
    return (
      <section className="flex-[0.75] min-h-[165px] rounded-[14px] border border-[#164E3B] bg-[#0D261F] px-4 py-3.5 flex flex-col justify-between gap-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-[#10B981]" />
            <span className="text-xs font-bold text-[#10B981] uppercase tracking-wider">
              Descarga Completada
            </span>
          </div>
          {lastDownload.size && lastDownload.size !== "0 MB" && lastDownload.size !== "Completado" && (
            <span className="text-[11px] font-mono bg-[#0C0C0F] text-[#E4E4E7] border border-[#164E3B] px-2 py-0.5 rounded-md tabular-nums">
              {lastDownload.size}
            </span>
          )}
        </div>

        <div className="bg-[#0C0C0F] border border-[#164E3B] rounded-[10px] p-2.5 min-w-0">
          <p className="text-xs font-semibold text-white truncate" title={lastDownload.title}>
            {lastDownload.title}
          </p>
          <p className="text-[10px] font-mono text-[#A1A1AA] truncate mt-0.5" title={lastDownload.url}>
            {lastDownload.format?.toUpperCase()} • {lastDownload.quality} • {lastDownload.url}
          </p>
        </div>

        <button
          onClick={() => {
            if (lastDownload.destFolder) {
              invoke("open_folder", { path: lastDownload.destFolder }).catch(() => {
                openUrl(`file://${lastDownload.destFolder}`).catch(() => {});
              });
            }
          }}
          className="vp-btn bg-[#10B981] hover:bg-[#059669] text-[#09090B] font-bold py-2 text-xs w-full border border-[#10B981]"
        >
          <Folder size={14} /> Abrir carpeta de destino
        </button>
      </section>
    );
  }

  // ESTADO EN ESPERA (SIEMPRE VISIBLE)
  return (
    <section className="flex-[0.75] min-h-[165px] vp-card px-4 py-3.5 flex flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          <span className="text-xs font-semibold text-white">Motor listo</span>
        </div>
        <span className="text-[11px] font-mono bg-[#0D261F] text-[#10B981] border border-[#164E3B] px-2 py-0.5 rounded-md font-semibold">
          yt-dlp + FFmpeg
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-[#0C0C0F] border border-[#272732] rounded-[10px] p-2 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">VELOCIDAD</span>
          <span className="text-xs font-mono font-bold text-[#E4E4E7] tabular-nums">0.0 MB/s</span>
        </div>
        <div className="bg-[#0C0C0F] border border-[#272732] rounded-[10px] p-2 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">PROGRESO</span>
          <span className="text-xs font-mono font-bold text-[#E4E4E7] tabular-nums">0%</span>
        </div>
        <div className="bg-[#0C0C0F] border border-[#272732] rounded-[10px] p-2 flex flex-col gap-0.5">
          <span className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">ETA</span>
          <span className="text-xs font-mono font-bold text-[#E4E4E7] tabular-nums">--:--</span>
        </div>
      </div>

      {lastDownload ? (
        <div className="flex items-center justify-between gap-2 bg-[#0C0C0F] border border-[#272732] rounded-[10px] px-2.5 py-1.5 min-w-0">
          <span className="text-[11px] text-[#A1A1AA] truncate" title={lastDownload.title}>
            Último: <strong className="text-[#E4E4E7] font-medium">{lastDownload.title}</strong>
          </span>
          <button
            onClick={() => {
              if (lastDownload.destFolder) {
                invoke("open_folder", { path: lastDownload.destFolder }).catch(() => {
                  openUrl(`file://${lastDownload.destFolder}`).catch(() => {});
                });
              }
            }}
            className="text-[11px] text-[#A855F7] hover:text-white font-semibold shrink-0 flex items-center gap-1 cursor-pointer"
            title="Abrir carpeta del último archivo"
          >
            <Folder size={12} /> Abrir
          </button>
        </div>
      ) : (
        <div className="text-[11px] text-[#71717A] font-mono">
          Listo para analizar y descargar enlaces.
        </div>
      )}
    </section>
  );
}

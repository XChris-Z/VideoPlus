import { Clock, Download, LayoutGrid, RefreshCw, Sparkles } from "lucide-react";
import { APP_VERSION } from "../version";

interface SidebarProps {
  updatingEngines: boolean;
  updatingApp: boolean;
  updateAvailable: boolean;
  onOpenHistory: () => void;
  onUpdateEngines: () => void;
  onUpdateApp: () => void;
  onOpenWhatsNew: () => void;
}

export function Sidebar({
  updatingEngines,
  updatingApp,
  updateAvailable,
  onOpenHistory,
  onUpdateEngines,
  onUpdateApp,
  onOpenWhatsNew,
}: SidebarProps) {
  return (
    <aside className="w-[228px] shrink-0 bg-[#111115] border-r border-[#22222A] p-4 flex flex-col justify-between gap-4 select-none">
      <div className="flex flex-col gap-5">
        {/* Brand */}
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[#8B2CF5] flex items-center justify-center shrink-0 mt-0.5">
            <Download size={16} className="text-white" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-extrabold tracking-wider text-sm text-white uppercase leading-tight">
              VIDEOPLUS
            </span>
            <span className="text-[11px] text-[#A1A1AA] leading-snug mt-0.5">
              YouTube, Instagram, X/Twitter, TikTok y más.
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1.5">
          <button
            type="button"
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-semibold bg-[#1F1133] border border-[#4C1D95] text-[#C4B5FD] text-left cursor-default"
          >
            <LayoutGrid size={15} className="text-[#C4B5FD] shrink-0" />
            <span>Descargador</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#18181F] border border-transparent hover:border-[#22222A] transition-colors text-left cursor-pointer"
          >
            <Clock size={15} className="shrink-0" />
            <span>Ver Historial</span>
          </button>

          <button
            type="button"
            onClick={onUpdateEngines}
            disabled={updatingEngines}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[10px] text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#18181F] border border-transparent hover:border-[#22222A] transition-colors text-left cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={15} className={`shrink-0 ${updatingEngines ? "animate-spin text-[#A855F7]" : ""}`} />
            <span>{updatingEngines ? "Actualizando..." : "Actualizar Motor"}</span>
          </button>

          <button
            type="button"
            onClick={onUpdateApp}
            disabled={updatingApp}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[10px] text-xs font-medium text-[#A1A1AA] hover:text-white hover:bg-[#18181F] border border-transparent hover:border-[#22222A] transition-colors text-left cursor-pointer disabled:opacity-50"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Sparkles size={15} className="shrink-0" />
              <span className="truncate">{updatingApp ? "Buscando..." : "Actualizar App"}</span>
            </span>
            {updateAvailable && (
              <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" title="Actualización disponible" />
            )}
          </button>
        </nav>
      </div>

      {/* Bottom Mini Card: MOTOR ACTIVO */}
      <div className="bg-[#0C0C0F] border border-[#22222A] rounded-[12px] p-3 flex flex-col gap-1.5">
        <span className="text-[10px] font-bold text-[#A1A1AA] uppercase tracking-wider">
          MOTOR ACTIVO
        </span>
        <span className="text-xs font-mono font-semibold text-[#A855F7]">
          yt-dlp · estable
        </span>
        <button
          type="button"
          onClick={onOpenWhatsNew}
          className="text-[11px] text-[#E4E4E7] hover:text-[#C4B5FD] underline underline-offset-2 text-left cursor-pointer mt-0.5 w-fit"
        >
          Ver notas v{APP_VERSION}
        </button>
      </div>
    </aside>
  );
}

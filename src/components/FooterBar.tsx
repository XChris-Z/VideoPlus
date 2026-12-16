import { APP_VERSION } from "../version";

interface FooterBarProps {
  engineStatus: string;
  onOpenWhatsNew: () => void;
}

export function FooterBar({ engineStatus, onOpenWhatsNew }: FooterBarProps) {
  const lower = engineStatus.toLowerCase();
  const isError = lower.includes("error");
  const isReady =
    lower.includes("listo") ||
    lower.includes("éxito") ||
    lower.includes("última versión") ||
    lower.includes("actualizada");

  const dotColorClass = isError
    ? "bg-[#EF4444]"
    : isReady
    ? "bg-[#10B981]"
    : "bg-amber-500";

  return (
    <footer className="h-[34px] bg-[#121216] border-t border-[#22222A] flex items-center justify-between px-4 text-xs shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColorClass}`} />
        <span className="text-[#A1A1AA] font-mono truncate">{engineStatus}</span>
      </div>

      <div className="flex items-center gap-3 shrink-0 text-[#A1A1AA] font-medium">
        <button
          type="button"
          onClick={onOpenWhatsNew}
          className="font-mono text-[#E4E4E7] bg-[#18181F] hover:bg-[#21212B] border border-[#272732] hover:border-[#8B2CF5] px-2 py-0.5 rounded text-[11px] transition-colors cursor-pointer"
          title="Ver novedades de esta versión"
        >
          v{APP_VERSION}
        </button>
        <span>
          Desarrollado por <span className="text-[#A855F7] font-semibold">XChris-Z</span>
        </span>
      </div>
    </footer>
  );
}

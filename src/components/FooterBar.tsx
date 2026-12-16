import { APP_VERSION } from "../version";

interface FooterBarProps {
  engineStatus: string;
}

export function FooterBar({ engineStatus }: FooterBarProps) {
  const lower = engineStatus.toLowerCase();
  const isError = lower.includes("error");
  const isReady =
    lower.includes("listo") ||
    lower.includes("éxito") ||
    lower.includes("última versión") ||
    lower.includes("actualizada");

  const dotColorClass = isError
    ? "bg-red-500"
    : isReady
    ? "bg-emerald-500"
    : "bg-amber-500";

  return (
    <footer className="h-9 bg-[#09090b] border-t border-[#27272f] flex items-center justify-between px-4 text-xs shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColorClass}`} />
        <span className="text-zinc-400 font-mono truncate">{engineStatus}</span>
      </div>

      <div className="flex items-center gap-3 shrink-0 text-zinc-500 font-medium">
        <span className="font-mono text-zinc-400 bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-[11px]">
          v{APP_VERSION}
        </span>
        <span>
          Desarrollado por <span className="text-violet-400 font-semibold">XChris-Z</span>
        </span>
      </div>
    </footer>
  );
}

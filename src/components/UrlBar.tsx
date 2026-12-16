import React from "react";
import { AlertCircle, CheckCircle2, ClipboardPaste, Film, Loader2, X } from "lucide-react";
import { PlatformTheme } from "../utils/platform";

interface UrlBarProps {
  url: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClear: () => void;
  onPaste: () => void;
  pasteStatus: "idle" | "pasted" | "empty";
  loadingInfo: boolean;
  platform: PlatformTheme;
}

export function UrlBar({
  url,
  onChange,
  onClear,
  onPaste,
  pasteStatus,
  loadingInfo,
  platform,
}: UrlBarProps) {
  return (
    <section
      className={`bg-[#121216] px-3.5 py-2 rounded-[14px] border border-[#22222A] flex items-center gap-2 transition-colors ${platform.focusBorderClass}`}
    >
      <div className="pl-1 pr-1.5 text-[#A855F7] shrink-0">
        <Film size={19} />
      </div>

      <input
        type="text"
        value={url}
        onChange={onChange}
        placeholder="Pega la URL del video o playlist aquí (YouTube, X, TikTok, Instagram...)"
        className="flex-1 bg-transparent border-none outline-none text-[#E4E4E7] placeholder:text-[#A1A1AA] py-2 text-sm md:text-base font-medium min-w-0"
      />

      {url && platform.label && (
        <span
          className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg border shrink-0 ${platform.badgeClass}`}
        >
          {platform.label}
        </span>
      )}

      {url && (
        loadingInfo ? (
          <div className="px-2.5 py-1 flex items-center gap-1.5 text-xs font-semibold text-[#0EA5E9] bg-[#0B2233] border border-[#164E63] rounded-lg shrink-0">
            <Loader2 size={14} className="animate-spin" /> Analizando...
          </div>
        ) : (
          <div className="px-2.5 py-1 flex items-center gap-1.5 text-xs font-semibold text-[#10B981] bg-[#0D261F] border border-[#164E3B] rounded-lg shrink-0">
            <CheckCircle2 size={14} /> Listo
          </div>
        )
      )}

      <button
        type="button"
        onClick={onClear}
        disabled={!url}
        className="vp-btn vp-btn-secondary px-3.5 py-2 text-xs md:text-sm shrink-0"
        title="Limpiar enlace"
      >
        <X size={15} /> Limpiar
      </button>

      <button
        type="button"
        onClick={onPaste}
        className={`vp-btn px-4 py-2 text-xs md:text-sm shrink-0 border ${
          pasteStatus === "pasted"
            ? "bg-[#0D261F] text-[#10B981] border-[#164E3B]"
            : pasteStatus === "empty"
            ? "bg-[#261013] text-[#EF4444] border-[#7F1D1D]"
            : "vp-btn-primary"
        }`}
        title="Pegar enlace del portapapeles"
      >
        {pasteStatus === "pasted" ? (
          <>
            <CheckCircle2 size={16} />
            <span>¡Pegado!</span>
          </>
        ) : pasteStatus === "empty" ? (
          <>
            <AlertCircle size={16} />
            <span>¡Vacío!</span>
          </>
        ) : (
          <>
            <ClipboardPaste size={16} />
            <span>Pegar</span>
          </>
        )}
      </button>
    </section>
  );
}

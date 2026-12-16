import { AnimatePresence, motion } from "framer-motion";
import { Download, Info, ShieldCheck, Sparkles, X, Zap } from "lucide-react";
import { EngineVersions } from "../types";
import { APP_VERSION } from "../version";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
  versions: EngineVersions;
}

export function AboutModal({ open, onClose, versions }: AboutModalProps) {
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
            className="bg-[#111115] border border-[#27272f] rounded-2xl w-full max-w-md flex flex-col overflow-hidden pointer-events-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#27272f] bg-[#18181d]">
              <h2 className="font-semibold text-base flex items-center gap-2 text-zinc-100">
                <Info size={18} className="text-violet-400" /> Información y Motores
              </h2>
              <button
                onClick={onClose}
                className="vp-btn vp-btn-secondary p-1.5 rounded-lg text-zinc-400 hover:text-white"
                title="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 bg-violet-600 rounded-xl flex items-center justify-center shrink-0">
                  <Download className="text-white" size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-zinc-100 text-base">VideoPlus</h3>
                  <p className="text-xs text-zinc-400 font-mono">v{APP_VERSION}</p>
                </div>
              </div>

              <div className="bg-[#09090b] p-3.5 rounded-xl border border-[#27272f] flex flex-col gap-2.5">
                <div className="flex justify-between items-center border-b border-[#27272f] pb-2">
                  <span className="text-xs font-medium text-zinc-300">Motor (yt-dlp)</span>
                  <span className="text-xs font-mono bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-violet-300">
                    {versions.yt_dlp}
                  </span>
                </div>
                <div className="flex justify-between items-center border-b border-[#27272f] pb-2">
                  <span className="text-xs font-medium text-zinc-300">Conversor (ffmpeg)</span>
                  <span className="text-xs font-mono bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-sky-300">
                    {versions.ffmpeg}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-zinc-300">Sistema Operativo</span>
                  <span className="text-xs font-mono bg-[#18181d] border border-[#27272f] px-2 py-0.5 rounded text-zinc-400">
                    Windows
                  </span>
                </div>
              </div>

              {/* Características técnicas del motor */}
              <div className="flex flex-col gap-2.5">
                <div className="bg-[#09090b] border border-[#27272f] rounded-xl p-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-800 flex items-center justify-center shrink-0 text-emerald-400 mt-0.5">
                    <ShieldCheck size={16} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-zinc-200">Aislamiento Temp Seguro</span>
                    <span className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                      Fragmentos temporales aislados en AppData local para cero bloqueos en OneDrive.
                    </span>
                  </div>
                </div>

                <div className="bg-[#09090b] border border-[#27272f] rounded-xl p-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-violet-950 border border-violet-800 flex items-center justify-center shrink-0 text-violet-400 mt-0.5">
                    <Zap size={16} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-zinc-200">Aceleración Multihilo</span>
                    <span className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                      Descarga en paralelo de 4 hilos por fragmento con estabilizador de bitrate.
                    </span>
                  </div>
                </div>

                <div className="bg-[#09090b] border border-[#27272f] rounded-xl p-3 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-sky-950 border border-sky-800 flex items-center justify-center shrink-0 text-sky-400 mt-0.5">
                    <Sparkles size={16} />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs font-semibold text-zinc-200">Soporte HLS &amp; 4K UHD</span>
                    <span className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                      Fusión automática de video + audio con FFmpeg en calidad original sin pérdidas.
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-center text-zinc-500">
                Desarrollado por <span className="text-violet-400 font-semibold">XChris-Z</span>
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

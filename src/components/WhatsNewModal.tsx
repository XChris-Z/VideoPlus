import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { APP_VERSION, WHATS_NEW_CHANGES } from "../version";

interface WhatsNewModalProps {
  open: boolean;
  onClose: () => void;
}

export function WhatsNewModal({ open, onClose }: WhatsNewModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="absolute inset-0 z-[150] bg-black/75 flex items-center justify-center p-4"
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
                <Sparkles size={18} className="text-violet-400" /> Novedades en v{APP_VERSION}
              </h2>
              <button
                onClick={onClose}
                className="vp-btn vp-btn-secondary p-1.5 rounded-lg text-zinc-400 hover:text-white"
                title="Cerrar"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-3">
              <p className="text-xs text-zinc-400">
                VideoPlus se actualizó correctamente. Estos son los cambios más recientes:
              </p>

              <ul className="flex flex-col gap-2">
                {WHATS_NEW_CHANGES.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 bg-[#09090b] border border-[#27272f] rounded-xl p-3 text-xs text-zinc-200 leading-relaxed"
                  >
                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={onClose}
                className="vp-btn vp-btn-primary w-full py-2.5 text-xs mt-1"
              >
                Entendido
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

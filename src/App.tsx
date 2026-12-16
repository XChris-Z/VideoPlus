import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  Download,
  CheckCircle2, Folder, MonitorPlay,
  Video, Music, Clock, X, AlertCircle, Info,
  ListVideo, Loader2, ExternalLink
} from "lucide-react";
import { downloadDir, join } from '@tauri-apps/api/path';
import { readText } from '@tauri-apps/plugin-clipboard-manager';
import { AboutModal } from "./components/AboutModal";
import { HistoryModal } from "./components/HistoryModal";
import { UrlBar } from "./components/UrlBar";
import { FooterBar } from "./components/FooterBar";
import { ActiveDownloadPanel } from "./components/ActiveDownloadPanel";
import { UpdateToast, UpdateToastState } from "./components/UpdateToast";
import { WhatsNewModal } from "./components/WhatsNewModal";
import { detectPlatform } from "./utils/platform";
import { APP_VERSION } from "./version";

interface QueueItem {
  index: number;
  title: string;
  status: 'completed' | 'downloading' | 'pending';
  percent: number;
}

function App() {
  const [url, setUrl] = useState("");
  const activeDownloadRef = useRef<{ url: string; title: string; format: string; quality: string }>({
    url: "",
    title: "",
    format: "",
    quality: ""
  });
  const [format, setFormat] = useState(() => localStorage.getItem('vplus_format') || "video");
  const [quality, setQuality] = useState(() => localStorage.getItem('vplus_quality') || "1080p");
  const [browser, setBrowser] = useState(() => localStorage.getItem('vplus_browser') || "firefox");
  const [destFolder, setDestFolder] = useState(() => {
    const saved = localStorage.getItem('vplus_destFolder') || "";
    if (saved.endsWith("DownloadsVideoPlus")) {
      return saved.replace(/DownloadsVideoPlus$/, "Downloads\\VideoPlus");
    }
    return saved;
  });
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [infoError, setInfoError] = useState("");
  const [progress, setProgress] = useState(0);
  const [playlist, setPlaylist] = useState(false);
  const [stats, setStats] = useState({ downloaded: "", size: "0 MB", speed: "0 MB/s", eta: "--:--", status: "" });
  const [playlistQueue, setPlaylistQueue] = useState<{
    currentItem: number;
    totalItems: number;
    items: QueueItem[];
  }>({
    currentItem: 0,
    totalItems: 0,
    items: []
  });
  const [lastDownload, setLastDownload] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('vplus_last_download') || 'null');
    } catch {
      return null;
    }
  });
  const [pasteStatus, setPasteStatus] = useState<'idle' | 'pasted' | 'empty'>('idle');
  const [engineStatus, setEngineStatus] = useState("Verificando motores...");
  const [history, setHistory] = useState<any[]>([]);

  const [videoInfo, setVideoInfo] = useState<any>(null);
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [updatingApp, setUpdatingApp] = useState(false);
  const [updatingEngines, setUpdatingEngines] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [versions, setVersions] = useState({ yt_dlp: "Cargando...", ffmpeg: "Cargando..." });
  const [currentItem, setCurrentItem] = useState<string | null>(null);
  const [totalItems, setTotalItems] = useState<string | null>(null);
  const [currentItemTitle, setCurrentItemTitle] = useState<string | null>(null);
  const [updateToast, setUpdateToast] = useState<UpdateToastState>({
    visible: false,
    phase: "searching",
    message: "",
  });

  useEffect(() => {
    const lastSeen = localStorage.getItem('vplus_last_seen_version');
    if (lastSeen && lastSeen !== APP_VERSION) {
      setShowWhatsNew(true);
    }
    localStorage.setItem('vplus_last_seen_version', APP_VERSION);

    const startupTimer = setTimeout(async () => {
      try {
        const update = await check();
        if (update) {
          setUpdateAvailable(true);
          setUpdateToast({
            visible: true,
            phase: "available",
            message: `Actualización nueva disponible: v${update.version}`,
          });
        }
      } catch {
        // Silencioso al iniciar si no hay conexión o repo privado
      }
    }, 2000);

    return () => clearTimeout(startupTimer);
  }, []);

  useEffect(() => {
    if (!showNotification) return;

    const timer = setTimeout(() => {
      setShowNotification(false);
    }, 7000);

    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('#btn-notification-open-folder')) {
        return;
      }
      setShowNotification(false);
    };

    const timeoutId = setTimeout(() => {
      window.addEventListener('click', handleGlobalClick);
    }, 100);

    return () => {
      clearTimeout(timer);
      clearTimeout(timeoutId);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, [showNotification]);

  useEffect(() => {
    // Escuchar progreso de descarga de motores
    const unlistenEngine = listen<any>("engine-download-progress", (event) => {
      setEngineStatus(`Actualizando yt-dlp... ${event.payload.progress.toFixed(1)}%`);
    });

    // Escuchar progreso del video (SOLO actualiza datos visuales, no interrumpe ni marca completado por sí solo)
    const unlistenVideo = listen<any>("download-progress", (event) => {
      const p = event.payload;
      setProgress(p.percent);
      setStats({
        downloaded: p.downloaded || "",
        size: p.size,
        speed: p.speed,
        eta: p.eta,
        status: p.status
      });
      setCurrentItem(p.current_item || null);
      setTotalItems(p.total_items || null);
      if (p.item_title) {
        setCurrentItemTitle(p.item_title);
      } else if (p.percent === 0) {
        setCurrentItemTitle(null);
      }

      if (p.current_item) {
        const cur = parseInt(p.current_item, 10);
        const tot = p.total_items ? parseInt(p.total_items, 10) : cur;
        if (!isNaN(cur) && cur > 0) {
          setPlaylistQueue(prev => {
            const finalTot = Math.max(tot, cur, prev.totalItems);
            const items = [...prev.items];
            while (items.length < finalTot) {
              const idx = items.length + 1;
              items.push({
                index: idx,
                title: idx === cur && p.item_title ? p.item_title : `Elemento #${idx}`,
                status: idx < cur ? 'completed' : (idx === cur ? 'downloading' : 'pending'),
                percent: idx < cur ? 100 : 0
              });
            }
            if (items[cur - 1]) {
              if (p.item_title) {
                items[cur - 1].title = p.item_title;
              }
              items[cur - 1].status = p.percent >= 100 ? 'completed' : 'downloading';
              items[cur - 1].percent = p.percent;
            }
            for (let i = 0; i < cur - 1; i++) {
              if (items[i]) {
                items[i].status = 'completed';
                items[i].percent = 100;
              }
            }
            return {
              currentItem: cur,
              totalItems: finalTot,
              items
            };
          });
        }
      }
    });

    // Iniciar copia de motores de resources a local app data
    invoke("check_and_download_engines").then(() => {
      setEngineStatus("Motor Local: yt-dlp Listo ✅");
    }).catch(err => {
      setEngineStatus(`Error de motores: ${err}`);
    });

    // Cargar historial
    invoke("get_history").then((res: any) => {
      try { 
        const parsed = JSON.parse(res);
        setHistory(parsed);
        if (!localStorage.getItem('vplus_last_download') && Array.isArray(parsed) && parsed.length > 0) {
          const last = parsed[parsed.length - 1];
          setLastDownload(last);
        }
      } catch(e) {}
    });

    // Cargar directorio de descargas por defecto si está vacío
    if (!localStorage.getItem('vplus_destFolder') || localStorage.getItem('vplus_destFolder')?.endsWith("DownloadsVideoPlus")) {
      downloadDir().then(async (dir) => {
        const cleanDefault = await join(dir, "VideoPlus");
        setDestFolder(cleanDefault);
        localStorage.setItem('vplus_destFolder', cleanDefault);
      });
    }

    return () => {
      unlistenVideo.then(f => f());
      unlistenEngine.then(f => f());
    }
  }, []);

  useEffect(() => { localStorage.setItem('vplus_format', format); }, [format]);
  useEffect(() => { localStorage.setItem('vplus_quality', quality); }, [quality]);
  useEffect(() => { localStorage.setItem('vplus_browser', browser); }, [browser]);
  useEffect(() => { if (destFolder) localStorage.setItem('vplus_destFolder', destFolder); }, [destFolder]);

  const handleUpdateApp = async () => {
    const currentVersion = `v${APP_VERSION}`;
    const formatUpdaterError = (err: unknown): string => {
      const msg = String(err || "").toLowerCase();
      if (msg.includes("signature") || msg.includes("pubkey") || msg.includes("verify") || msg.includes("minisign")) {
        return "Error de firma digital al verificar la actualización.";
      }
      if (msg.includes("network") || msg.includes("fetch") || msg.includes("timeout") || msg.includes("connection") || msg.includes("dns") || msg.includes("404") || msg.includes("50")) {
        return "Error de red al conectar con GitHub Releases.";
      }
      return `Error al actualizar: ${String(err)}`;
    };

    try {
      setUpdatingApp(true);
      setUpdateToast({
        visible: true,
        phase: "searching",
        message: "Buscando actualizaciones...",
      });
      let updateFound = false;
      let updaterErrorMsg = "";

      // 1. Intentar primero con el actualizador nativo de Tauri
      try {
        const update = await check();
        if (update) {
          updateFound = true;
          setUpdateToast({
            visible: true,
            phase: "downloading",
            message: `Descargando v${update.version}...`,
            progress: 0,
          });
          await invoke("stop_child_processes").catch(() => {});
          setDownloading(false);
          try {
            let contentLength = 0;
            let downloadedBytes = 0;
            await update.downloadAndInstall((event: any) => {
              if (event.event === "Started") {
                contentLength = event.data?.contentLength || 0;
              } else if (event.event === "Progress") {
                downloadedBytes += event.data?.chunkLength || 0;
                const pct = contentLength > 0 ? Math.min(100, (downloadedBytes / contentLength) * 100) : 0;
                setUpdateToast({
                  visible: true,
                  phase: "downloading",
                  message: `Descargando v${update.version}...`,
                  progress: pct,
                });
              } else if (event.event === "Finished") {
                setUpdateToast({
                  visible: true,
                  phase: "downloading",
                  message: "Instalando y reiniciando...",
                  progress: 100,
                });
              }
            });
          } catch (installErr) {
            console.error("Error instalando actualización:", installErr);
            setUpdateToast({
              visible: true,
              phase: "error",
              message: formatUpdaterError(installErr),
            });
            return;
          }
          await relaunch();
          return;
        }
      } catch (updaterErr) {
        console.warn("Tauri updater check no pudo completarse:", updaterErr);
        updaterErrorMsg = formatUpdaterError(updaterErr);
      }

      // 2. Comprobación de respaldo contra la API de GitHub Releases
      let githubCheckOk = false;
      try {
        const response = await fetch("https://api.github.com/repos/XChris-Z/VideoPlus/releases/latest");
        if (response.ok) {
          githubCheckOk = true;
          const data = await response.json();
          const remoteTag = data.tag_name || "";

          if (remoteTag && remoteTag !== currentVersion) {
            updateFound = true;
            setUpdateToast({
              visible: true,
              phase: "available",
              message: `Nueva versión ${remoteTag} disponible en GitHub`,
            });
            if (data.html_url) {
              await openUrl(data.html_url);
            }
            return;
          }
        } else {
          updaterErrorMsg = `Error de red (HTTP ${response.status}) al consultar GitHub.`;
        }
      } catch (ghErr) {
        console.warn("GitHub API check falló:", ghErr);
        if (!updaterErrorMsg) {
          updaterErrorMsg = formatUpdaterError(ghErr);
        }
      }

      if (!updateFound) {
        if (!githubCheckOk && updaterErrorMsg) {
          setUpdateToast({
            visible: true,
            phase: "error",
            message: updaterErrorMsg,
          });
        } else {
          setUpdateToast({
            visible: true,
            phase: "up-to-date",
            message: `Ya tienes la última versión (${currentVersion})`,
          });
          setTimeout(() => {
            setUpdateToast((prev) => (prev.phase === "up-to-date" ? { ...prev, visible: false } : prev));
          }, 4500);
        }
      }
    } catch (e: any) {
      console.error(e);
      setUpdateToast({
        visible: true,
        phase: "error",
        message: formatUpdaterError(e),
      });
    } finally {
      setUpdatingApp(false);
    }
  };

  const handleUpdateEngines = async () => {
    try {
      setUpdatingEngines(true);
      setEngineStatus("Descargando nuevo yt-dlp...");
      await invoke("update_engines");
      setEngineStatus("Motor actualizado con éxito ✅");
    } catch (e) {
      console.error(e);
      setEngineStatus(`Error actualizando motor: ${e}`);
    } finally {
      setUpdatingEngines(false);
    }
  };

  const saveToHistory = async (entry?: any) => {
    const current = activeDownloadRef.current;
    const targetUrl = entry?.url || current.url;
    if (!targetUrl) return;

    try {
      const raw: any = await invoke("get_history");
      let currentHistory: any[] = [];
      try {
        currentHistory = JSON.parse(raw);
        if (!Array.isArray(currentHistory)) currentHistory = [];
      } catch {
        currentHistory = [];
      }

      // Evitar guardar duplicado si la última descarga es idéntica en menos de 10s
      const lastEntry = currentHistory[currentHistory.length - 1];
      if (lastEntry && lastEntry.url === targetUrl && (Date.now() - new Date(lastEntry.date).getTime() < 10000)) {
        return;
      }

      const newEntry = entry || {
        url: current.url,
        format: current.format,
        quality: current.quality,
        date: new Date().toISOString(),
        title: current.title || current.url,
        size: stats.size && stats.size !== "0 MB" && stats.size !== "Completado" && stats.size !== "Calculando..." ? stats.size : (stats.downloaded || undefined),
        destFolder: localStorage.getItem('vplus_destFolder') || destFolder
      };

      const newHistory = [...currentHistory, newEntry];
      setHistory(newHistory);
      await invoke("save_history", { historyJson: JSON.stringify(newHistory) });
    } catch (err) {
      console.error("Error guardando historial:", err);
    }
  };

  const handleClearHistory = async () => {
    setHistory([]);
    await invoke("save_history", { historyJson: "[]" });
  };

  const fetchVideoInfo = async (targetUrl: string, targetBrowser: string, isPlaylistMode: boolean = playlist) => {
    if (!targetUrl || !targetUrl.startsWith("http")) return;
    setLoadingInfo(true);
    setVideoInfo(null);
    setInfoError("");
    try {
      const info: any = await invoke("get_video_info", {
        url: targetUrl,
        browser: targetBrowser,
        playlist: isPlaylistMode,
      });
      const isPlaylistInfo = info._type === "playlist" || Array.isArray(info.entries);
      const playlistCount = info.playlist_count ?? (Array.isArray(info.entries) ? info.entries.length : 0);
      const resolvedThumb =
        info.thumbnail ||
        info.thumbnails?.[info.thumbnails?.length - 1]?.url ||
        info.entries?.[0]?.thumbnails?.[0]?.url ||
        "";
      setVideoInfo({
        title: info.title || (isPlaylistInfo ? "Playlist" : "Video Desconocido"),
        uploader: info.uploader || info.channel || info.extractor_key || (isPlaylistInfo ? "Playlist" : "Canal Desconocido"),
        thumbnail: resolvedThumb,
        duration: isPlaylistInfo ? `${playlistCount} videos` : (info.duration_string || "--:--")
      });
    } catch (error: any) {
      console.error("Error fetching video info", error);
      setInfoError(error.toString());
    } finally {
      setLoadingInfo(false);
    }
  };

  const handleShowAbout = async () => {
    setShowAbout(true);
    try {
      const res: any = await invoke("get_engine_versions");
      setVersions(res);
    } catch (e) {
      setVersions({ yt_dlp: "Error", ffmpeg: "Error" });
    }
  };

  useEffect(() => {
    if (url && url.startsWith("http")) {
      fetchVideoInfo(url, browser);
    }
  }, [browser]);

  const handlePaste = async () => {
    try {
      let text = "";
      try {
        const nativeText = await invoke<string>("read_clipboard");
        if (nativeText && nativeText.trim()) {
          text = nativeText.trim();
        }
      } catch (nativeErr) {
        console.warn("Lectura nativa Rust aviso:", nativeErr);
      }

      if (!text) {
        try {
          const tauriText = await readText();
          if (tauriText && tauriText.trim()) {
            text = tauriText.trim();
          }
        } catch (tauriErr) {
          console.warn("Tauri clipboard plugin fallo:", tauriErr);
        }
      }

      if (!text && navigator.clipboard && navigator.clipboard.readText) {
        try {
          const webText = await navigator.clipboard.readText();
          if (webText && webText.trim()) {
            text = webText.trim();
          }
        } catch {}
      }

      if (text) {
        const clean = text.trim();
        setUrl(clean);
        setPasteStatus('pasted');
        setTimeout(() => setPasteStatus('idle'), 2000);
        if (clean.startsWith("http")) {
          fetchVideoInfo(clean, browser);
        }
      } else {
        setPasteStatus('empty');
        setTimeout(() => setPasteStatus('idle'), 2000);
      }
    } catch (err) {
      console.error("Failed to read clipboard contents: ", err);
      setPasteStatus('empty');
      setTimeout(() => setPasteStatus('idle'), 2000);
    }
  };

  const handleUrlChange = (e: any) => {
    const newUrl = e.target.value;
    setUrl(newUrl);
    if (newUrl.startsWith("http")) {
       fetchVideoInfo(newUrl, browser);
    }
  };

  const handleSelectFolder = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        title: 'Seleccionar carpeta de descarga'
      });
      if (selected && typeof selected === 'string') {
        setDestFolder(selected);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFormatChange = (newFormat: string) => {
    setFormat(newFormat);
    if (newFormat === 'audio') {
      if (!quality.endsWith('k') && quality !== 'audio-best') {
        setQuality('320k');
      }
    } else {
      if (quality.endsWith('k') || quality === 'audio-best') {
        setQuality('1080p');
      }
    }
  };

  const handleDownload = async () => {
    if (!url || downloading) return;
    activeDownloadRef.current = {
      url,
      title: videoInfo?.title || url,
      format,
      quality
    };
    setDownloading(true);
    setDownloadError("");
    setProgress(0);
    setPlaylistQueue({ currentItem: 0, totalItems: 0, items: [] });
    setStats({ downloaded: "", size: "Calculando...", speed: "-", eta: "--:--", status: "Iniciando..." });

    try {
      await invoke("start_download", {
        url,
        format,
        quality,
        destFolder,
        playlist: playlist,
        browser
      });

      // Se ejecuta ÚNICAMENTE al terminar exitosamente el proceso completo de descarga
      setProgress(100);
      setStats(prev => ({ ...prev, status: "Completado", speed: "-", eta: "00:00" }));
      setPlaylistQueue(prev => {
        if (prev.items.length > 0) {
          return {
            ...prev,
            items: prev.items.map(it => ({ ...it, status: 'completed' as const, percent: 100 }))
          };
        }
        return prev;
      });

      const current = activeDownloadRef.current;
      const finalInfo = {
        title: current.title || url,
        url: current.url || url,
        size: stats.size && stats.size !== "0 MB" && stats.size !== "Completado" && stats.size !== "Calculando..." ? stats.size : (stats.downloaded || "Completado"),
        format: current.format,
        quality: current.quality,
        destFolder: localStorage.getItem('vplus_destFolder') || destFolder,
        date: new Date().toISOString()
      };
      setLastDownload(finalInfo);
      localStorage.setItem('vplus_last_download', JSON.stringify(finalInfo));
      await saveToHistory(finalInfo);

      // Activar notificación una sola vez
      setShowNotification(true);
    } catch (error: any) {
      console.error("Error en descarga:", error);
      setDownloadError(error.toString());
    } finally {
      setDownloading(false);
    }
  };

  const handleCancelDownload = async () => {
    try {
      await invoke("cancel_download");
    } catch (err) {
      console.error("Error cancelando descarga:", err);
    } finally {
      setDownloading(false);
      setProgress(0);
      setPlaylistQueue({ currentItem: 0, totalItems: 0, items: [] });
      setStats({ downloaded: "", size: "0 MB", speed: "-", eta: "--:--", status: "Descarga cancelada" });
    }
  };

  const platformTheme = detectPlatform(url, playlist);
  const [showHistory, setShowHistory] = useState(false);

  return (
    <div className="h-screen max-h-screen bg-[#09090b] text-zinc-50 flex flex-col font-sans select-none relative overflow-hidden">
      <AnimatePresence>
        {/* Floating Non-blocking Toast Notification */}
        {showNotification && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className="fixed bottom-11 left-1/2 -translate-x-1/2 z-[200] w-[92%] max-w-lg bg-[#111115] border border-emerald-700 text-emerald-100 p-4 rounded-2xl flex items-center justify-between gap-4 pointer-events-auto"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div className="w-11 h-11 rounded-xl bg-emerald-950 border border-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="text-emerald-400" size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-emerald-300 text-sm sm:text-base leading-tight">
                    ¡Descarga Completada con Éxito!
                  </h3>
                  {lastDownload?.size && lastDownload.size !== "Completado" && lastDownload.size !== "0 MB" && (
                    <span className="text-[10px] font-mono bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-800 font-semibold">
                      {lastDownload.size}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-300 truncate mt-0.5 font-medium" title={lastDownload?.title}>
                  {lastDownload?.title || "Archivo guardado"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {lastDownload?.destFolder && (
                <button
                  id="btn-notification-open-folder"
                  onClick={(e) => {
                    e.stopPropagation();
                    invoke("open_folder", { path: lastDownload.destFolder }).catch(() => {
                      openUrl(`file://${lastDownload.destFolder}`).catch(() => {});
                    });
                  }}
                  className="vp-btn bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs"
                  title="Abrir carpeta de destino"
                >
                  <Folder size={14} /> Abrir
                </button>
              )}
              <button
                onClick={() => setShowNotification(false)}
                className="vp-btn vp-btn-secondary p-1.5 text-zinc-400 hover:text-white"
                title="Cerrar notificación"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <UpdateToast
        state={updateToast}
        onClose={() => setUpdateToast((prev) => ({ ...prev, visible: false }))}
        onAction={handleUpdateApp}
      />

      <WhatsNewModal open={showWhatsNew} onClose={() => setShowWhatsNew(false)} />

      <AboutModal open={showAbout} onClose={() => setShowAbout(false)} versions={versions} />

      <HistoryModal
        open={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        onClearHistory={handleClearHistory}
      />

      {/* Header (Draggable for Tauri) */}
      <header
        data-tauri-drag-region
        className="h-[56px] min-h-[56px] bg-[#121216] border-b border-[#22222A] flex items-center justify-between px-4 sticky top-0 z-50 shrink-0"
      >
        <div className="flex items-center gap-3 pointer-events-none min-w-0">
          <div className="w-8 h-8 rounded-[10px] bg-[#8B2CF5] flex items-center justify-center shrink-0">
            <Download size={16} className="text-white" />
          </div>
          <div className="flex flex-col min-w-0">
            <h1 className="font-extrabold tracking-wider text-sm text-white uppercase leading-tight">
              VIDEOPLUS
            </h1>
            <span className="hidden sm:inline text-[11px] text-[#A1A1AA] truncate leading-tight">
              YouTube • Instagram • X/Twitter • TikTok • Playlists
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleUpdateEngines}
            disabled={updatingEngines}
            className="vp-btn vp-btn-secondary px-3 py-1.5 text-xs rounded-full"
          >
            {updatingEngines ? "Actualizando..." : "Actualizar Motor"}
          </button>
          <button
            onClick={handleUpdateApp}
            disabled={updatingApp}
            className="vp-btn px-3 py-1.5 text-xs rounded-full bg-[#1E1033] hover:bg-[#2A1647] text-[#E4E4E7] border border-[#8B2CF5]"
          >
            {updateAvailable && (
              <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" title="Nueva actualización disponible" />
            )}
            {updatingApp ? "Buscando..." : "Actualizar App"}
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className="vp-btn vp-btn-secondary px-3 py-1.5 text-xs rounded-full"
          >
            <Clock size={13} /> Ver Historial
          </button>
          <button
            onClick={handleShowAbout}
            className="vp-btn vp-btn-secondary p-1.5 rounded-full text-[#A1A1AA] hover:text-white"
            title="Información y Motores"
          >
            <Info size={15} />
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 max-w-[1360px] w-full mx-auto px-[18px] py-[14px] overflow-y-auto lg:overflow-hidden flex flex-col gap-3">

        {/* 12-Column Bento Cockpit Grid: rows auto 1fr */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-3 flex-1 min-h-0">

          {/* TILE 1: Barra de Comando URL (grid-column: 1 / -1) */}
          <div className="lg:col-span-12">
            <UrlBar
              url={url}
              onChange={handleUrlChange}
              onClear={() => {
                setUrl("");
                setVideoInfo(null);
                setInfoError("");
                setProgress(0);
                setDownloadError("");
              }}
              onPaste={handlePaste}
              pasteStatus={pasteStatus}
              loadingInfo={loadingInfo}
              platform={platformTheme}
            />
          </div>

          {/* COLUMNA IZQUIERDA (5 cols): Tile 2 (Vista Previa flex:1.25) + Tile 3 (Telemetría flex:0.75) */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
            {/* TILE 2: Vista Previa */}
            <section className="flex-[1.25] min-h-0 vp-card px-4 py-3.5 flex flex-col gap-2.5 overflow-hidden">
              <div className="flex items-center justify-between shrink-0">
                <span className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                  VISTA PREVIA
                </span>
                <span className="text-[10px] font-mono bg-[#0C0C0F] border border-[#272732] px-2 py-0.5 rounded text-[#A855F7] font-semibold">
                  {playlist ? "Playlist" : (platformTheme.label || "Video")}
                </span>
              </div>

              <div className="flex-1 min-h-[130px] bg-[#0C0C0F] rounded-[10px] flex items-center justify-center relative overflow-hidden border border-[#272732]">
                {videoInfo?.thumbnail ? (
                  <img src={videoInfo.thumbnail} alt="Video thumbnail" className="w-full h-full object-cover" />
                ) : (
                  <MonitorPlay size={44} className={loadingInfo ? "text-[#8B2CF5] animate-pulse" : "text-[#272732]"} />
                )}
                <div className="absolute bottom-2 right-2 bg-[#09090B] px-2 py-0.5 rounded-md text-xs text-[#E4E4E7] font-mono flex items-center gap-1.5 border border-[#272732] tabular-nums">
                  <Clock size={12} /> {videoInfo?.duration || "--:--"}
                </div>
              </div>

              <div className="flex flex-col gap-0.5 shrink-0">
                <h3 className="font-bold text-sm text-white line-clamp-1 leading-snug" title={videoInfo?.title}>
                  {loadingInfo ? "Cargando información..." : (videoInfo?.title || "Esperando video...")}
                </h3>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-[#A855F7] font-semibold truncate">
                    {videoInfo?.uploader || "Autor / Canal"}
                  </p>
                  {history.some(h => h.url === url) && (
                    <span className="text-[10px] bg-[#0D261F] text-[#10B981] px-2 py-0.5 rounded-full border border-[#164E3B] shrink-0 font-medium">
                      Ya descargado
                    </span>
                  )}
                </div>
                {infoError && (
                  <div className="mt-1 text-xs text-[#FCA5A5] bg-[#261013] p-2 rounded-lg border border-[#7F1D1D] max-h-14 overflow-y-auto">
                    <span className="font-semibold flex items-center gap-1 text-[#EF4444]"><AlertCircle size={12} /> Error:</span>
                    <span className="font-mono text-[11px] block">{infoError}</span>
                  </div>
                )}
              </div>
            </section>

            {/* TILE 3: Telemetría / Estado SIEMPRE VISIBLE */}
            <ActiveDownloadPanel
              downloading={downloading}
              downloadError={downloadError}
              progress={progress}
              stats={stats}
              title={videoInfo?.title || url}
              playlist={playlist}
              currentItem={currentItem}
              totalItems={totalItems}
              currentItemTitle={currentItemTitle}
              lastDownload={lastDownload}
              onCancel={handleCancelDownload}
            />
          </div>

          {/* COLUMNA DERECHA (7 cols): 2 columnas x 4 filas (auto auto auto 1fr) */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 lg:grid-rows-[auto_auto_auto_1fr] gap-3 min-h-0">

            {/* TILE 4: Formato de Salida (fila 1 izq) */}
            <section className="vp-card px-4 py-3.5 flex flex-col justify-between gap-2.5">
              <span className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                FORMATO DE SALIDA
              </span>
              <div className="grid grid-cols-2 gap-1.5 bg-[#0C0C0F] p-1 rounded-[10px] border border-[#272732]">
                <button
                  onClick={() => handleFormatChange('video')}
                  className={`vp-btn py-2 rounded-[8px] text-xs md:text-sm ${
                    format === 'video'
                      ? 'bg-[#8B2CF5] text-white'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Video size={15} /> Video
                </button>
                <button
                  onClick={() => handleFormatChange('audio')}
                  className={`vp-btn py-2 rounded-[8px] text-xs md:text-sm ${
                    format === 'audio'
                      ? 'bg-[#8B2CF5] text-white'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  <Music size={15} /> Audio
                </button>
              </div>
            </section>

            {/* TILE 5: Calidad / Resolución (fila 1 der) */}
            <section className="vp-card px-4 py-3.5 flex flex-col justify-between gap-2.5">
              <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                {format === 'audio' ? 'CALIDAD DE AUDIO' : 'CALIDAD / RESOLUCIÓN'}
              </label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value)}
                className="vp-control px-3 py-2.5 text-xs md:text-sm w-full"
              >
                {format === 'audio' ? (
                  <>
                    <option value="320k">MP3 — 320 kbps</option>
                    <option value="256k">MP3 — 256 kbps</option>
                    <option value="192k">MP3 — 192 kbps</option>
                    <option value="128k">MP3 — 128 kbps</option>
                  </>
                ) : (
                  <>
                    <option value="best">Máxima Calidad (Best)</option>
                    <option value="2160p">4K Ultra HD (2160p)</option>
                    <option value="1440p">2K QHD (1440p)</option>
                    <option value="1080p">Full HD (1080p)</option>
                    <option value="720p">HD (720p)</option>
                    <option value="480p">SD (480p)</option>
                  </>
                )}
              </select>
            </section>

            {/* TILE 6: Carpeta de Destino (fila 2, ancho completo col derecha) */}
            <section className="sm:col-span-2 vp-card px-4 py-3.5 flex flex-col gap-2">
              <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                CARPETA DE DESTINO
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={destFolder}
                  title={destFolder}
                  className="vp-control flex-1 px-3 py-2 font-mono text-xs text-[#E4E4E7] truncate min-w-0"
                />
                <button
                  onClick={handleSelectFolder}
                  className="vp-btn vp-btn-secondary px-3.5 py-2 text-xs shrink-0"
                  title="Cambiar carpeta de destino"
                >
                  <Folder size={14} /> Cambiar
                </button>
                <button
                  onClick={() => {
                    if (destFolder) {
                      invoke("open_folder", { path: destFolder }).catch(() => {
                        openUrl(`file://${destFolder}`).catch(() => {});
                      });
                    }
                  }}
                  className="vp-btn vp-btn-secondary w-9 h-9 p-0 shrink-0"
                  title="Abrir carpeta en el Explorador"
                >
                  <ExternalLink size={14} className="text-[#A855F7]" />
                </button>
              </div>
            </section>

            {/* TILE 7: Modo Playlist (fila 3 izq) */}
            <section
              onClick={() => setPlaylist(!playlist)}
              className={`vp-card px-4 py-3.5 flex items-center justify-between cursor-pointer select-none transition-colors ${
                playlist ? 'border-[#8B2CF5] bg-[#1E1033]' : 'hover:border-[#3B3B4A]'
              }`}
            >
              <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                <span className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                  MODO PLAYLIST
                </span>
                <span className="text-xs font-semibold text-white truncate">
                  {playlist ? 'Playlist completa' : 'Solo video individual'}
                </span>
              </div>
              <div className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${playlist ? 'bg-[#8B2CF5]' : 'bg-[#272732]'}`}>
                <motion.div
                  layout
                  initial={false}
                  animate={{ x: playlist ? 20 : 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="w-4 h-4 bg-white rounded-full"
                />
              </div>
            </section>

            {/* TILE 8: Cookies / Sesión (fila 3 der) */}
            <section className="vp-card px-4 py-3.5 flex flex-col justify-between gap-2">
              <label className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                COOKIES / SESIÓN
              </label>
              <select
                value={browser}
                onChange={(e) => setBrowser(e.target.value)}
                className="vp-control px-3 py-2 text-xs md:text-sm w-full"
              >
                <option value="none">Ninguno</option>
                <option value="firefox">Firefox (Recomendado)</option>
                <option value="chrome">Chrome</option>
                <option value="edge">Edge</option>
              </select>
            </section>

            {/* TILE 9: Panel de Lanzamiento / CTA (fila 4, llena el alto restante) */}
            <section className="sm:col-span-2 vp-card px-4 py-3.5 flex flex-col justify-between gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#A1A1AA] uppercase tracking-wider">
                  RESUMEN ACTIVO
                </span>
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                  <span className="bg-[#18181F] border border-[#272732] px-2.5 py-0.5 rounded-md text-white font-semibold">
                    {format === 'audio' ? 'Audio' : 'Video'}
                  </span>
                  <span className="bg-[#1E1033] border border-[#8B2CF5] px-2.5 py-0.5 rounded-md text-[#A855F7] font-semibold">
                    {quality}
                  </span>
                  <span className="bg-[#18181F] border border-[#272732] px-2.5 py-0.5 rounded-md text-[#E4E4E7]">
                    {playlist ? 'Playlist' : 'Individual'}
                  </span>
                  <span className="bg-[#18181F] border border-[#272732] px-2.5 py-0.5 rounded-md text-[#A1A1AA]">
                    {browser === 'none' ? 'Sin cookies' : browser.charAt(0).toUpperCase() + browser.slice(1)}
                  </span>
                </div>
              </div>

              <button
                onClick={handleDownload}
                disabled={downloading}
                className={`vp-btn w-full min-h-[52px] rounded-[12px] font-extrabold text-sm md:text-base tracking-wide border ${
                  downloading
                    ? 'bg-[#18181F] border-[#272732] text-[#A1A1AA] cursor-not-allowed'
                    : 'vp-btn-primary'
                }`}
              >
                <Download size={20} className={downloading ? "animate-pulse" : ""} />
                {downloading ? "DESCARGANDO..." : "INICIAR DESCARGA"}
              </button>
            </section>
          </div>
        </div>

        {/* Playlist Queue Card */}
        <AnimatePresence>
          {playlist && playlistQueue.items.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="vp-card border-[#8B2CF5] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#22222A]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#1E1033] border border-[#8B2CF5] flex items-center justify-center text-[#A855F7]">
                    <ListVideo size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      Cola de Descarga de Playlist
                      <span className="text-xs font-mono bg-[#1E1033] text-[#A855F7] px-2 py-0.5 rounded-full border border-[#8B2CF5] font-semibold">
                        {playlistQueue.currentItem} / {playlistQueue.totalItems} videos
                      </span>
                    </h3>
                    <p className="text-xs text-[#A1A1AA]">
                      {playlistQueue.currentItem > 0 && playlistQueue.currentItem <= playlistQueue.totalItems
                        ? `Descargando Video ${playlistQueue.currentItem} de ${playlistQueue.totalItems}...`
                        : "Procesando lista..."}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-mono font-bold text-[#A855F7] tabular-nums">
                  {Math.round(((Math.max(0, playlistQueue.currentItem - 1) + (progress / 100)) / Math.max(playlistQueue.totalItems, 1)) * 100)}% Global
                </span>
              </div>

              <div className="h-2 w-full bg-[#0C0C0F] rounded-full overflow-hidden border border-[#272732]">
                <div
                  className="h-full bg-[#8B2CF5] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round(((Math.max(0, playlistQueue.currentItem - 1) + (progress / 100)) / Math.max(playlistQueue.totalItems, 1)) * 100))}%` }}
                />
              </div>

              <div className="max-h-56 overflow-y-auto pr-1 flex flex-col gap-1.5">
                {playlistQueue.items.map((item) => (
                  <div
                    key={item.index}
                    className={`flex items-center justify-between p-2 rounded-xl border text-xs transition-colors ${
                      item.status === 'downloading'
                        ? 'bg-[#1E1033] border-[#8B2CF5] text-white'
                        : item.status === 'completed'
                        ? 'bg-[#0C0C0F] border-[#164E3B] text-[#A1A1AA]'
                        : 'bg-[#0C0C0F] border-[#272732] text-[#A1A1AA]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                        item.status === 'downloading'
                          ? 'bg-[#8B2CF5] text-white'
                          : item.status === 'completed'
                          ? 'bg-[#0D261F] text-[#10B981] border border-[#164E3B]'
                          : 'bg-[#18181F] text-[#A1A1AA]'
                      }`}>
                        #{item.index < 10 ? `0${item.index}` : item.index}
                      </span>
                      <span className={`truncate font-medium ${item.status === 'downloading' ? 'text-white font-semibold' : ''}`} title={item.title}>
                        {item.title}
                      </span>
                    </div>

                    <div className="shrink-0 ml-2">
                      {item.status === 'downloading' && (
                        <div className="flex items-center gap-1.5 bg-[#1E1033] text-[#A855F7] px-2 py-0.5 rounded-full border border-[#8B2CF5] font-mono text-[11px] font-semibold tabular-nums">
                          <Loader2 size={12} className="animate-spin text-[#A855F7]" />
                          <span>{progress}%</span>
                        </div>
                      )}
                      {item.status === 'completed' && (
                        <div className="flex items-center gap-1 bg-[#0D261F] text-[#10B981] px-2 py-0.5 rounded-full border border-[#164E3B] text-[11px] font-semibold">
                          <CheckCircle2 size={12} />
                          <span>Completado</span>
                        </div>
                      )}
                      {item.status === 'pending' && (
                        <div className="flex items-center gap-1 bg-[#18181F] text-[#A1A1AA] px-2 py-0.5 rounded-full border border-[#272732] text-[11px]">
                          <Clock size={12} />
                          <span>En cola</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      <FooterBar engineStatus={engineStatus} onOpenWhatsNew={() => setShowWhatsNew(true)} />
    </div>
  );
}

export default App;

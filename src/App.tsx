import { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { open } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  Download, Settings,
  CheckCircle2, Folder, MonitorPlay,
  Video, Music, HardDrive, Clock, Globe, X, AlertCircle, Info,
  ListVideo, Loader2
} from "lucide-react";
import { downloadDir } from '@tauri-apps/api/path';
import { readText } from '@tauri-apps/plugin-clipboard-manager';
import { AboutModal } from "./components/AboutModal";
import { HistoryModal } from "./components/HistoryModal";
import { UrlBar } from "./components/UrlBar";
import { FooterBar } from "./components/FooterBar";
import { detectPlatform } from "./utils/platform";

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
  const [destFolder, setDestFolder] = useState(() => localStorage.getItem('vplus_destFolder') || "");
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
  const [versions, setVersions] = useState({ yt_dlp: "Cargando...", ffmpeg: "Cargando..." });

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
    if (!localStorage.getItem('vplus_destFolder')) {
      downloadDir().then(dir => setDestFolder(dir + "VideoPlus"));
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
    const currentVersion = "v2.0.0";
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
      setEngineStatus("Buscando actualizaciones...");
      let updateFound = false;
      let updaterErrorMsg = "";

      // 1. Intentar primero con el actualizador nativo de Tauri
      try {
        const update = await check();
        if (update) {
          updateFound = true;
          setEngineStatus(`Cerrando procesos y descargando v${update.version}...`);
          await invoke("stop_child_processes").catch(() => {});
          setDownloading(false);
          try {
            await update.downloadAndInstall();
          } catch (installErr) {
            console.error("Error instalando actualización:", installErr);
            setEngineStatus(formatUpdaterError(installErr));
            return;
          }
          setEngineStatus("Actualización instalada. Reiniciando...");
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
            setEngineStatus(`Nueva versión ${remoteTag} disponible en GitHub`);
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
          setEngineStatus(updaterErrorMsg);
        } else {
          setEngineStatus(`Ya tienes la última versión (${currentVersion}) ✅`);
        }
      }
    } catch (e: any) {
      console.error(e);
      setEngineStatus(formatUpdaterError(e));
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
        className="h-10 bg-[#111115] border-b border-[#27272f] flex items-center justify-between px-4 sticky top-0 z-50 shrink-0"
      >
        <div className="flex items-center gap-2 pointer-events-none">
          <span className="w-2.5 h-2.5 rounded-sm bg-violet-600" />
          <span className="font-bold tracking-wider text-xs text-zinc-200 uppercase">VideoPlus</span>
        </div>
        <button
          onClick={handleShowAbout}
          className="vp-btn vp-btn-secondary p-1.5 rounded-lg text-zinc-400 hover:text-white"
          title="Información y Motores"
        >
          <Info size={16} />
        </button>
      </header>

      <main className="flex-1 min-h-0 overflow-y-auto px-6 lg:px-10 py-3.5 flex flex-col gap-3.5 max-w-[1440px] mx-auto w-full">

        {/* TITLE & ACTIONS */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white uppercase">
              VideoPlus
            </h1>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
              <span>Descarga de</span>
              <span className="flex items-center gap-1 text-zinc-300"><Globe size={13} /> YouTube,</span>
              <span className="text-zinc-300">Instagram,</span>
              <span className="text-zinc-300">X/Twitter,</span>
              <span className="text-zinc-300">TikTok y más.</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <button
              onClick={handleUpdateEngines}
              disabled={updatingEngines}
              className="vp-btn vp-btn-secondary px-3.5 py-2 text-xs"
            >
              {updatingEngines ? "Actualizando..." : "Actualizar Motor"}
            </button>
            <button
              onClick={handleUpdateApp}
              disabled={updatingApp}
              className="vp-btn px-3.5 py-2 text-xs bg-[#1f1733] hover:bg-[#2b1f47] text-violet-200 border border-violet-700"
            >
              {updatingApp ? "Buscando..." : "Actualizar App"}
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className="vp-btn vp-btn-secondary px-3.5 py-2 text-xs"
            >
              <Clock size={14} /> Ver Historial
            </button>
          </div>
        </div>

        {/* URL Input Section */}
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

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">

          {/* Preview Card */}
          <section className="lg:col-span-5 vp-card overflow-hidden flex flex-col">
            <div className="aspect-video min-h-[155px] max-h-[195px] bg-[#09090b] flex items-center justify-center relative overflow-hidden border-b border-[#27272f]">
              {videoInfo?.thumbnail ? (
                <img src={videoInfo.thumbnail} alt="Video thumbnail" className="w-full h-full object-cover" />
              ) : (
                <MonitorPlay size={44} className={loadingInfo ? "text-violet-500 animate-pulse" : "text-zinc-800"} />
              )}
              <div className="absolute bottom-2 right-2 bg-[#09090b] px-2 py-0.5 rounded-md text-xs text-zinc-200 font-mono flex items-center gap-1.5 border border-[#27272f]">
                <Clock size={12} /> {videoInfo?.duration || "--:--"}
              </div>
            </div>
            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-zinc-100 line-clamp-2 leading-snug">
                  {loadingInfo ? "Cargando información..." : (videoInfo?.title || "Esperando video...")}
                </h3>
                <div className="flex items-center justify-between mt-1.5">
                  <p className="text-xs text-violet-400 font-semibold truncate pr-2">
                    {videoInfo?.uploader || "Autor / Canal"}
                  </p>
                  {history.some(h => h.url === url) && (
                    <span className="text-[11px] bg-emerald-950 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-800 shrink-0 font-medium">
                      Ya descargado
                    </span>
                  )}
                </div>
              </div>
              {infoError && (
                <div className="text-xs text-red-300 bg-red-950 p-2 rounded-xl border border-red-800 max-h-20 overflow-y-auto">
                  <span className="font-semibold flex items-center gap-1.5"><AlertCircle size={13} /> Error de extracción:</span>
                  <span className="font-mono mt-0.5 opacity-90 text-[11px] block">{infoError}</span>
                </div>
              )}
            </div>
          </section>

          {/* Options Panel */}
          <section className="lg:col-span-7 vp-card p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#27272f]">
              <Settings size={18} className="text-violet-400" />
              <h2 className="font-bold text-sm text-zinc-100">Configuración de Descarga</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Formato</label>
                <div className="flex bg-[#09090b] rounded-xl p-1 border border-[#27272f]">
                  <button
                    onClick={() => handleFormatChange('video')}
                    className={`vp-btn flex-1 py-1.5 rounded-lg text-xs ${
                      format === 'video' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Video size={15} /> Video
                  </button>
                  <button
                    onClick={() => handleFormatChange('audio')}
                    className={`vp-btn flex-1 py-1.5 rounded-lg text-xs ${
                      format === 'audio' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Music size={15} /> Audio
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                  {format === 'audio' ? 'Calidad / Formato Audio' : 'Calidad / Resol.'}
                </label>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                  className="vp-control px-3 py-2 text-xs md:text-sm"
                >
                  {format === 'audio' ? (
                    <>
                      <option value="320k">MP3 — 320 kbps (Máxima Calidad)</option>
                      <option value="256k">MP3 — 256 kbps (Muy Alta)</option>
                      <option value="192k">MP3 — 192 kbps (Estándar)</option>
                      <option value="128k">MP3 — 128 kbps (Ligero)</option>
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
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Destino</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={destFolder}
                  className="vp-control flex-1 px-3 py-1.5 text-xs md:text-sm text-zinc-400 truncate"
                />
                <button
                  onClick={handleSelectFolder}
                  className="vp-btn vp-btn-secondary px-3 py-1.5 text-xs shrink-0"
                  title="Seleccionar carpeta"
                >
                  <Folder size={15} /> Cambiar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                className={`flex items-center justify-between p-2.5 rounded-xl border transition-colors cursor-pointer select-none ${
                  playlist
                    ? 'bg-[#1f1733] border-violet-600'
                    : 'bg-[#09090b] border-[#27272f] hover:border-[#3b3b47]'
                }`}
                onClick={() => setPlaylist(!playlist)}
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${playlist ? 'bg-violet-600' : 'bg-zinc-700'}`}>
                    <motion.div
                      layout
                      initial={false}
                      animate={{ x: playlist ? 16 : 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className="w-4 h-4 bg-white rounded-full"
                    />
                  </div>
                  <div>
                    <span className={`text-xs block font-semibold ${playlist ? 'text-violet-100' : 'text-zinc-300'}`}>
                      Playlist
                    </span>
                    <span className="text-[11px] text-zinc-500 block leading-tight">
                      {playlist ? 'Descargar lista completa' : 'Solo video individual'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap">
                  Cookies:
                </label>
                <select
                  value={browser}
                  onChange={(e) => setBrowser(e.target.value)}
                  className="vp-control flex-1 px-3 py-2 text-xs md:text-sm"
                >
                  <option value="none">Ninguno</option>
                  <option value="firefox">Firefox (Recomendado)</option>
                  <option value="chrome">Chrome</option>
                  <option value="edge">Edge</option>
                </select>
              </div>
            </div>

            {playlist && (
              <div className="text-xs text-violet-200 bg-[#1f1733] border border-violet-700 px-3 py-2 rounded-xl flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-violet-400 shrink-0" />
                <span>Modo Playlist Activo: Se descargarán los elementos conservando sus nombres originales.</span>
              </div>
            )}
          </section>
        </div>

        {/* Action Section */}
        <section className="flex flex-col gap-2.5">
          {/* Permanent Last Download Card */}
          {lastDownload && !downloading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between p-3 bg-[#111115] border border-emerald-800 rounded-2xl hover:border-emerald-600 transition-colors w-full min-w-0"
            >
              <div className="flex items-center gap-3 overflow-hidden pr-2 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-xl bg-emerald-950 border border-emerald-800 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={18} className="text-emerald-400" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
                      Último video descargado
                    </span>
                    {lastDownload.size && lastDownload.size !== "0 MB" && (
                      <span className="text-[11px] font-mono bg-[#18181d] text-violet-300 px-1.5 py-0.5 rounded font-semibold border border-[#27272f]">
                        {lastDownload.size}
                      </span>
                    )}
                  </div>
                  <span
                    className="text-xs md:text-sm font-semibold text-zinc-100 truncate mt-0.5 select-text"
                    title={lastDownload.title}
                  >
                    {lastDownload.title}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400 mt-0.5 font-mono">
                    <span className="bg-[#18181d] px-1.5 py-0.5 rounded text-zinc-300 font-semibold">{lastDownload.format?.toUpperCase()}</span>
                    {lastDownload.quality && (
                      <span className="bg-[#18181d] px-1.5 py-0.5 rounded text-sky-300">{lastDownload.quality}</span>
                    )}
                    <span>•</span>
                    <span className="text-zinc-400">{new Date(lastDownload.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                    {lastDownload.destFolder && (
                      <>
                        <span>•</span>
                        <span className="text-zinc-500 truncate max-w-[320px]" title={lastDownload.destFolder}>{lastDownload.destFolder}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  if (lastDownload.destFolder) {
                    invoke("open_folder", { path: lastDownload.destFolder }).catch(() => {
                      openUrl(`file://${lastDownload.destFolder}`).catch(() => {});
                    });
                  }
                }}
                className="vp-btn vp-btn-secondary px-3 py-1.5 text-xs shrink-0 ml-2"
                title="Abrir carpeta de destino"
              >
                <Folder size={14} className="text-emerald-400" /> Abrir Carpeta
              </button>
            </motion.div>
          )}

          <AnimatePresence>
            {(downloading || downloadError) && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col gap-2.5 vp-card p-4"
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
                    <div className="flex justify-between items-end">
                      <div className="flex flex-col gap-0.5 overflow-hidden pr-4">
                        <span className="text-xs font-mono text-zinc-400">{stats.status || "Descargando..."}</span>
                        <span className="font-bold text-sm text-zinc-100 line-clamp-1 truncate">{videoInfo?.title || url}</span>
                      </div>
                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-xl md:text-2xl font-extrabold text-zinc-100 font-mono">
                          {progress > 0 ? `${progress}%` : '...'}
                        </span>
                        {stats.downloaded && stats.size && stats.size !== "0 MB" && stats.size !== "Completado" && (
                          <span className="text-xs font-mono text-violet-300 font-semibold">
                            {stats.downloaded} / {stats.size}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="h-2 w-full bg-[#09090b] rounded-full overflow-hidden relative border border-[#27272f]">
                      {progress === 0 ? (
                        <motion.div
                          className={`h-full w-1/3 absolute rounded-full ${platformTheme.progressClass}`}
                          animate={{ left: ["-30%", "100%"] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        />
                      ) : (
                        <motion.div
                          className={`h-full ${progress === 100 ? 'bg-emerald-500' : platformTheme.progressClass}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${progress}%` }}
                          transition={{ type: "spring", stiffness: 120, damping: 22 }}
                        />
                      )}
                    </div>

                    <div className="flex justify-between items-center text-xs text-zinc-400 font-mono">
                      <div className="flex gap-4">
                        <span className="flex items-center gap-1.5">
                          <HardDrive size={13} className="text-violet-400" />
                          {stats.downloaded && stats.size && stats.size !== "0 MB" && stats.size !== "Completado"
                            ? <span className="text-zinc-200 font-semibold">{stats.downloaded} de {stats.size}</span>
                            : (stats.size !== "0 MB" ? stats.size : "Calculando peso...")}
                        </span>
                        <span className="text-emerald-400 font-semibold">{stats.speed}</span>
                      </div>
                      <span>ETA: {stats.eta !== "--:--" ? stats.eta : "N/A"}</span>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 w-full">
            <button
              onClick={handleDownload}
              disabled={downloading}
              className={`vp-btn flex-1 py-3.5 rounded-2xl font-extrabold text-sm md:text-base tracking-wide border ${
                downloading
                  ? 'bg-[#18181d] border-[#27272f] text-zinc-400 cursor-not-allowed'
                  : `text-white ${platformTheme.buttonClass}`
              }`}
            >
              <Download size={20} className={downloading ? "animate-pulse" : ""} />
              {downloading ? "DESCARGANDO..." : "INICIAR DESCARGA"}
            </button>
            {downloading && (
              <button
                onClick={handleCancelDownload}
                className="vp-btn px-5 py-3.5 bg-red-950 hover:bg-red-900 text-red-200 border border-red-800 rounded-2xl font-bold text-sm shrink-0"
                title="Cancelar descarga inmediatamente"
              >
                <X size={18} /> Cancelar
              </button>
            )}
          </div>

          {/* Playlist Queue Card */}
          <AnimatePresence>
            {playlist && playlistQueue.items.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="vp-card border-violet-700 p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#27272f]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#1f1733] border border-violet-700 flex items-center justify-center text-violet-400">
                      <ListVideo size={18} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
                        Cola de Descarga de Playlist
                        <span className="text-xs font-mono bg-[#1f1733] text-violet-300 px-2 py-0.5 rounded-full border border-violet-700 font-semibold">
                          {playlistQueue.currentItem} / {playlistQueue.totalItems} videos
                        </span>
                      </h3>
                      <p className="text-xs text-zinc-400">
                        {playlistQueue.currentItem > 0 && playlistQueue.currentItem <= playlistQueue.totalItems
                          ? `Descargando Video ${playlistQueue.currentItem} de ${playlistQueue.totalItems}...`
                          : "Procesando lista..."}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-violet-400">
                    {Math.round(((Math.max(0, playlistQueue.currentItem - 1) + (progress / 100)) / Math.max(playlistQueue.totalItems, 1)) * 100)}% Global
                  </span>
                </div>

                <div className="h-2 w-full bg-[#09090b] rounded-full overflow-hidden border border-[#27272f]">
                  <div
                    className="h-full bg-violet-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round(((Math.max(0, playlistQueue.currentItem - 1) + (progress / 100)) / Math.max(playlistQueue.totalItems, 1)) * 100))}%` }}
                  />
                </div>

                <div className="max-h-56 overflow-y-auto pr-1 flex flex-col gap-1.5">
                  {playlistQueue.items.map((item) => (
                    <div
                      key={item.index}
                      className={`flex items-center justify-between p-2 rounded-xl border text-xs transition-colors ${
                        item.status === 'downloading'
                          ? 'bg-[#1f1733] border-violet-600 text-violet-100'
                          : item.status === 'completed'
                          ? 'bg-[#09090b] border-emerald-800 text-zinc-400'
                          : 'bg-[#09090b] border-[#27272f] text-zinc-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className={`font-mono text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          item.status === 'downloading'
                            ? 'bg-violet-600 text-white'
                            : item.status === 'completed'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                            : 'bg-[#18181d] text-zinc-400'
                        }`}>
                          #{item.index < 10 ? `0${item.index}` : item.index}
                        </span>
                        <span className={`truncate font-medium ${item.status === 'downloading' ? 'text-zinc-100 font-semibold' : ''}`} title={item.title}>
                          {item.title}
                        </span>
                      </div>

                      <div className="shrink-0 ml-2">
                        {item.status === 'downloading' && (
                          <div className="flex items-center gap-1.5 bg-[#1f1733] text-violet-300 px-2 py-0.5 rounded-full border border-violet-700 font-mono text-[11px] font-semibold">
                            <Loader2 size={12} className="animate-spin text-violet-400" />
                            <span>{progress}%</span>
                          </div>
                        )}
                        {item.status === 'completed' && (
                          <div className="flex items-center gap-1 bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-800 text-[11px] font-semibold">
                            <CheckCircle2 size={12} />
                            <span>Completado</span>
                          </div>
                        )}
                        {item.status === 'pending' && (
                          <div className="flex items-center gap-1 bg-[#18181d] text-zinc-400 px-2 py-0.5 rounded-full border border-[#27272f] text-[11px]">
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
        </section>

      </main>

      <FooterBar engineStatus={engineStatus} />
    </div>
  );
}

export default App;

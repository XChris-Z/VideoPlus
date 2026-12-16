export interface VideoInfo {
  title: string;
  uploader: string;
  thumbnail: string;
  duration: string;
}

export interface DownloadStats {
  downloaded: string;
  size: string;
  speed: string;
  eta: string;
  status: string;
}

export interface PlaylistQueueItem {
  index: number;
  title: string;
  status: 'pending' | 'downloading' | 'completed';
  percent: number;
}

export interface PlaylistQueue {
  currentItem: number;
  totalItems: number;
  items: PlaylistQueueItem[];
}

export interface DownloadHistoryItem {
  title: string;
  url: string;
  size?: string;
  format: string;
  quality: string;
  destFolder: string;
  date: string;
}

export interface EngineVersions {
  yt_dlp: string;
  ffmpeg: string;
}

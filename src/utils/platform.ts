export interface PlatformTheme {
  id: 'youtube' | 'x' | 'tiktok' | 'instagram' | 'playlist' | 'default';
  label: string;
  focusBorderClass: string;
  badgeClass: string;
  buttonClass: string;
  progressClass: string;
}

export function detectPlatform(url: string, isPlaylistMode: boolean): PlatformTheme {
  const lower = (url || "").toLowerCase();
  const hasPlaylistParam =
    isPlaylistMode ||
    lower.includes("list=") ||
    lower.includes("/playlist") ||
    lower.includes("/sets/") ||
    lower.includes("/albums/");

  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return {
      id: hasPlaylistParam ? 'playlist' : 'youtube',
      label: hasPlaylistParam ? 'YouTube Playlist' : 'YouTube',
      focusBorderClass: 'focus-within:border-red-500',
      badgeClass: 'bg-red-950 text-red-300 border-red-700',
      buttonClass: 'bg-red-600 hover:bg-red-700 border-red-600',
      progressClass: 'bg-red-500',
    };
  }

  if (lower.includes("twitter.com") || lower.includes("x.com")) {
    return {
      id: 'x',
      label: 'X / Twitter',
      focusBorderClass: 'focus-within:border-sky-500',
      badgeClass: 'bg-sky-950 text-sky-300 border-sky-700',
      buttonClass: 'bg-sky-600 hover:bg-sky-700 border-sky-600',
      progressClass: 'bg-sky-500',
    };
  }

  if (lower.includes("tiktok.com")) {
    return {
      id: 'tiktok',
      label: 'TikTok',
      focusBorderClass: 'focus-within:border-zinc-400',
      badgeClass: 'bg-zinc-800 text-zinc-100 border-zinc-600',
      buttonClass: 'bg-zinc-800 hover:bg-zinc-700 border-zinc-600',
      progressClass: 'bg-zinc-200',
    };
  }

  if (lower.includes("instagram.com") || lower.includes("facebook.com")) {
    return {
      id: 'instagram',
      label: lower.includes("facebook.com") ? 'Facebook' : 'Instagram',
      focusBorderClass: 'focus-within:border-pink-500',
      badgeClass: 'bg-pink-950 text-pink-300 border-pink-700',
      buttonClass: 'bg-pink-600 hover:bg-pink-700 border-pink-600',
      progressClass: 'bg-pink-500',
    };
  }

  if (hasPlaylistParam && url) {
    return {
      id: 'playlist',
      label: 'Playlist',
      focusBorderClass: 'focus-within:border-violet-500',
      badgeClass: 'bg-violet-950 text-violet-300 border-violet-700',
      buttonClass: 'bg-violet-600 hover:bg-violet-700 border-violet-600',
      progressClass: 'bg-violet-500',
    };
  }

  return {
    id: 'default',
    label: url ? 'Web' : '',
    focusBorderClass: 'focus-within:border-violet-500',
    badgeClass: 'bg-violet-950 text-violet-300 border-violet-700',
    buttonClass: 'bg-violet-600 hover:bg-violet-700 border-violet-600',
    progressClass: 'bg-violet-500',
  };
}

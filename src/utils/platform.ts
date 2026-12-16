export interface PlatformTheme {
  id: 'youtube' | 'x' | 'tiktok' | 'instagram' | 'playlist' | 'default';
  label: string;
  focusBorderClass: string;
  badgeClass: string;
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
      focusBorderClass: 'focus-within:border-[#8B2CF5]',
      badgeClass: 'bg-[#261013] text-[#EF4444] border-[#7F1D1D]',
      progressClass: 'bg-[#8B2CF5]',
    };
  }

  if (lower.includes("twitter.com") || lower.includes("x.com")) {
    return {
      id: 'x',
      label: 'X / Twitter',
      focusBorderClass: 'focus-within:border-[#0EA5E9]',
      badgeClass: 'bg-[#0B2233] text-[#0EA5E9] border-[#164E63]',
      progressClass: 'bg-[#0EA5E9]',
    };
  }

  if (lower.includes("tiktok.com")) {
    return {
      id: 'tiktok',
      label: 'TikTok',
      focusBorderClass: 'focus-within:border-[#8B2CF5]',
      badgeClass: 'bg-[#18181F] text-[#E4E4E7] border-[#272732]',
      progressClass: 'bg-[#8B2CF5]',
    };
  }

  if (lower.includes("instagram.com") || lower.includes("facebook.com")) {
    return {
      id: 'instagram',
      label: lower.includes("facebook.com") ? 'Facebook' : 'Instagram',
      focusBorderClass: 'focus-within:border-[#8B2CF5]',
      badgeClass: 'bg-[#1E1033] text-[#A855F7] border-[#8B2CF5]',
      progressClass: 'bg-[#8B2CF5]',
    };
  }

  if (hasPlaylistParam && url) {
    return {
      id: 'playlist',
      label: 'Playlist',
      focusBorderClass: 'focus-within:border-[#8B2CF5]',
      badgeClass: 'bg-[#1E1033] text-[#A855F7] border-[#8B2CF5]',
      progressClass: 'bg-[#8B2CF5]',
    };
  }

  return {
    id: 'default',
    label: url ? 'Web' : '',
    focusBorderClass: 'focus-within:border-[#8B2CF5]',
    badgeClass: 'bg-[#18181F] text-[#E4E4E7] border-[#272732]',
    progressClass: 'bg-[#8B2CF5]',
  };
}

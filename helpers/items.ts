import type { MediaAsset } from './mediaLibrary';

type Base = { id: string; name: string; uri: string; kind: 'photo' | 'video' | 'file'; date: number | null };

/** Eintrag aus der Mediathek */
export type MediaItem = Base & { source: 'media'; asset: MediaAsset };
/** Datei aus dem Dateisystem */
export type FileItem = Base & { source: 'files'; size: number; extension: string; folder: string };

export type SwipeItem = MediaItem | FileItem;

export function toMediaItem(asset: MediaAsset): MediaItem {
  return {
    source: 'media',
    id: asset.id,
    name: asset.filename,
    uri: asset.uri,
    kind: asset.mediaType === 'video' ? 'video' : 'photo',
    date: asset.creationTime || null,
    asset,
  };
}

export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1).replace('.', ',')} ${units[unit]}`;
}

export function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}

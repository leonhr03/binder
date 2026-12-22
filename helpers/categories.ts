import type { IconName } from '../components/icon';

type Base = { title: string; description: string; color: string; icon: IconName };

export type MediaCategory = Base & {
  source: 'media';
  mediaType: 'photo' | 'video';
  screenshotsOnly?: boolean;
};

export type FileCategory = Base & {
  source: 'files';
  /** Ordner im gemeinsamen Speicher (Android). Ohne Angabe wird der ganze Speicher durchsucht. */
  path?: string;
  /** Nur diese Endungen (ohne Punkt, klein). Ohne Angabe: alle Dateien. */
  extensions?: string[];
  minBytes?: number;
  /** Immer den Ordner-Dialog zeigen, auch wenn voller Speicherzugriff möglich wäre. */
  alwaysPick?: boolean;
  androidOnly?: boolean;
};

export type Category = MediaCategory | FileCategory;

export const categories = {
  photos: { source: 'media', title: 'Bilder', description: 'Alle Fotos', color: '#4F7DF3', icon: 'image', mediaType: 'photo' },
  videos: { source: 'media', title: 'Videos', description: 'Alle Videos', color: '#E5484D', icon: 'video', mediaType: 'video' },
  screenshots: { source: 'media', title: 'Screenshots', description: 'Bildschirmfotos', color: '#8E4EC6', icon: 'screenshot', mediaType: 'photo', screenshotsOnly: true },
  downloads: { source: 'files', title: 'Downloads', description: 'Heruntergeladenes', color: '#0091FF', icon: 'download', path: 'Download' },
  documents: {
    source: 'files', title: 'Dokumente', description: 'PDF, Word, Excel …', color: '#F5A524', icon: 'document',
    extensions: ['pdf', 'doc', 'docx', 'odt', 'rtf', 'txt', 'md', 'xls', 'xlsx', 'ods', 'csv', 'ppt', 'pptx', 'odp', 'epub', 'pages', 'numbers', 'key'],
  },
  audio: {
    source: 'files', title: 'Audio', description: 'Musik & Aufnahmen', color: '#D6409F', icon: 'audio',
    extensions: ['mp3', 'm4a', 'aac', 'wav', 'flac', 'ogg', 'opus', 'wma', 'aiff', 'amr'],
  },
  archives: {
    source: 'files', title: 'Archive', description: 'ZIP, RAR, 7z …', color: '#978365', icon: 'archive',
    extensions: ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'bz2', 'xz'],
  },
  apps: {
    source: 'files', title: 'App-Dateien', description: 'APK-Installer', color: '#30A46C', icon: 'app',
    extensions: ['apk', 'apks', 'xapk', 'apkm'], androidOnly: true,
  },
  large: { source: 'files', title: 'Große Dateien', description: 'Ab 50 MB', color: '#F76B15', icon: 'large', minBytes: 50 * 1024 ** 2 },
  folder: { source: 'files', title: 'Ordner wählen', description: 'Beliebiger Ordner', color: '#5B6170', icon: 'folder', alwaysPick: true },
} satisfies Record<string, Category>;

export type CategoryKey = keyof typeof categories;

export const categoryKeys = Object.keys(categories) as CategoryKey[];

export function getCategory(key: string | undefined): Category | undefined {
  return key && Object.hasOwn(categories, key) ? categories[key as CategoryKey] : undefined;
}

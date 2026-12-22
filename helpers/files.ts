import { Linking, Platform } from 'react-native';
import { Directory, File } from 'expo-file-system';
import type { FileCategory } from './categories';
import type { FileItem } from './items';

const STORAGE_ROOT = 'file:///storage/emulated/0/';

const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'heif', 'bmp'];
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v', 'webm', 'mkv', '3gp'];

/**
 * Ordner, die für iOS/macOS eigentlich EINE Datei sind. Nicht hineinschauen –
 * sonst würden einzelne Bestandteile gelöscht und das Dokument wäre kaputt.
 */
const PACKAGE_EXTENSIONS = [
  'pages', 'numbers', 'key', 'rtfd', 'app', 'bundle', 'framework', 'band', 'logicx', 'photoslibrary',
  'fcpbundle', 'imovielibrary', 'xcodeproj', 'xcworkspace', 'playground', 'swiftpm', 'scriv', 'sparsebundle',
];

/** Ab Android 11 gibt es „Zugriff auf alle Dateien“. Sonst muss ein Ordner ausgewählt werden. */
export const supportsFullStorage = Platform.OS === 'android' && Number(Platform.Version) >= 30;

/**
 * Prüft den Vollzugriff, indem kurz eine leere Datei im Speicher-Root angelegt wird.
 * Das ist ohne Vollzugriff verboten; eine direkte Abfrage bietet Expo nicht an.
 */
export function hasFullStorageAccess(): boolean {
  if (!supportsFullStorage) return false;
  try {
    new Directory(STORAGE_ROOT).createFile(`.binder-${Date.now()}.txt`, 'text/plain').delete();
    return true;
  } catch {
    return false;
  }
}

export async function openFullStorageSettings(): Promise<void> {
  try {
    await Linking.sendIntent('android.settings.MANAGE_ALL_FILES_ACCESS_PERMISSION');
  } catch {
    await Linking.openSettings();
  }
}

/**
 * Zuletzt ausgewählter Ordner. Bewusst kein Router-Parameter: dort würden kodierte
 * Zeichen der URI verändert, und iOS erlaubt den Zugriff ohnehin nur bis zum App-Neustart.
 */
let pickedFolderUri: string | null = null;

/** Zeigt den Ordner-Dialog. Gibt false zurück, wenn abgebrochen wurde. */
export async function pickFolder(): Promise<boolean> {
  try {
    pickedFolderUri = (await Directory.pickDirectoryAsync()).uri;
    return true;
  } catch (error) {
    if (/cancel/i.test(String(error))) return false;
    throw error;
  }
}

/** Pfadteile einer URI, lesbar dekodiert (auch für content://-URIs von Android). */
function pathSegments(uri: string): string[] {
  let path = uri.replace(/\/+$/, '');
  try {
    path = decodeURIComponent(path);
  } catch {
    // ungültig kodiert → Rohtext verwenden
  }
  return path.split(uri.startsWith('content://') ? /[/:]/ : '/').filter(Boolean);
}

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

function shouldEnter(uri: string): boolean {
  const name = pathSegments(uri).at(-1) ?? '';
  if (name.startsWith('.') || PACKAGE_EXTENSIONS.includes(extensionOf(name))) return false;
  // App-Daten (z. B. WhatsApp-Backups) nicht anfassen
  return uri !== `${STORAGE_ROOT}Android/`;
}

/**
 * Sucht alle passenden Dateien inkl. Unterordnern, größte zuerst.
 * Durchsucht den Android-Speicher oder, wo das nicht geht, den ausgewählten Ordner.
 */
export async function scanFiles(
  category: FileCategory,
  isCancelled: () => boolean,
): Promise<FileItem[]> {
  const usePicked = category.alwaysPick || !supportsFullStorage;
  if (usePicked && !pickedFolderUri) throw new Error('Kein Ordner ausgewählt');
  const startUri = usePicked ? pickedFolderUri! : STORAGE_ROOT + (category.path ? `${category.path}/` : '');
  const queue: Directory[] = [new Directory(startUri)];
  const items: FileItem[] = [];

  for (let isStart = true; queue.length > 0 && !isCancelled(); isStart = false) {
    const directory = queue.pop()!;
    let entries: (Directory | File)[];
    try {
      entries = directory.list();
    } catch (error) {
      // Der Startordner muss lesbar sein, gesperrte Unterordner werden übersprungen
      if (isStart) throw error;
      console.warn('[Dateien] Ordner übersprungen:', directory.uri, error);
      continue;
    }

    for (const entry of entries) {
      if (entry instanceof Directory) {
        if (shouldEnter(entry.uri)) queue.push(entry);
        continue;
      }

      const segments = pathSegments(entry.uri);
      const name = segments.at(-1) ?? entry.uri;
      const extension = extensionOf(name);
      if (name.startsWith('.')) continue;
      if (category.extensions && !category.extensions.includes(extension)) continue;
      const size = entry.size;
      if (category.minBytes && size < category.minBytes) continue;

      items.push({
        source: 'files',
        id: entry.uri,
        uri: entry.uri,
        name,
        extension,
        size,
        date: entry.modificationTime,
        folder: segments.at(-2) ?? '',
        kind: IMAGE_EXTENSIONS.includes(extension) ? 'photo' : VIDEO_EXTENSIONS.includes(extension) ? 'video' : 'file',
      });
    }

    // Kurz abgeben, damit die Oberfläche flüssig bleibt
    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return items.sort((a, b) => b.size - a.size);
}

/** Löscht Dateien endgültig. Gibt die IDs zurück, bei denen es geklappt hat. */
export function deleteFiles(items: FileItem[]): string[] {
  return items
    .filter((item) => {
      try {
        new File(item.uri).delete();
        return true;
      } catch (error) {
        console.warn('[Dateien] Konnte nicht gelöscht werden:', item.uri, error);
        return false;
      }
    })
    .map((item) => item.id);
}

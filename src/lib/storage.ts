import { put, list, del, get, rename } from "@vercel/blob";
import { promises as fs } from "fs";
import path from "path";

export const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
export const MAX_DESKTOP_QUOTA = 20 * 1024 * 1024; // 20 MB

export interface StoredBlobItem {
  pathname: string;
  size: number;
  uploadedAt: string;
}

export interface FsEntry {
  name: string;
  path: string; // relative to desktop code, e.g. "Belgeler/notlar.txt" or "Belgeler/Ders"
  type: "file" | "folder";
  size: number;
  uploadedAt: string;
}

export interface DesktopSettings {
  wallpaper: string;
  theme: "dark" | "light";
}

export const DEFAULT_SETTINGS: DesktopSettings = {
  wallpaper: "aurora",
  theme: "dark",
};

const WELCOME_TEXT = `BulutOS Uzak Masaüstüne Hoş Geldiniz!

Bu masaüstü ve içindeki tüm dosyalar bulut depolamada tutulmaktadır.
Aynı masaüstü kodunu başka bir bilgisayar veya tarayıcıda girdiğinizde:
- Masaüstü, Belgeler ve Resimler klasörleriniz,
- Seçtiğiniz duvar kağıdı ve açık/koyu tema ayarlarınız,
- Düzenlediğiniz metinler, fotoğraflar ve PDF belgeleriniz
olduğu gibi karşınıza gelir.

İyi çalışmalar! (BTÖ-303 Web Tabanlı Programlama)
`;

export function validateDesktopCode(code: string | null | undefined): string {
  const trimmed = (code ?? "").trim();
  if (!/^[a-zA-Z0-9]{3,20}$/.test(trimmed)) {
    throw new Error(
      "Geçersiz masaüstü kodu! Kod yalnızca İngilizce harf ve rakamlardan (a-z, 0-9) oluşmalı ve 3 ile 20 karakter arasında olmalıdır."
    );
  }
  return trimmed;
}

export function sanitizeRelPath(relPath: string | null | undefined): string {
  if (!relPath) return "";
  const cleaned = relPath
    .replace(/\\/g, "/")
    .split("/")
    .map((seg) => seg.trim())
    .filter((seg) => seg.length > 0);

  for (const seg of cleaned) {
    if (seg === "." || seg === "..") {
      throw new Error("Geçersiz dosya yolu.");
    }
    if (/[<>:"|?*\x00-\x1f]/.test(seg)) {
      throw new Error(`Geçersiz karakter içeren ad: "${seg}"`);
    }
  }
  return cleaned.join("/");
}

function isVercelBlobConfigured(): boolean {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN)
  );
}

function getBlobAccessMode(): "public" | "private" {
  if (process.env.BLOB_ACCESS === "private") return "private";
  if (process.env.BLOB_ACCESS === "public") return "public";
  const token = process.env.BLOB_READ_WRITE_TOKEN ?? "";
  if (token.includes("_private_")) return "private";
  return "public";
}

const LOCAL_STORAGE_ROOT = path.join(process.cwd(), ".local-blob-storage");

function getLocalFilePath(blobPathname: string): string {
  const safeParts = blobPathname.split("/").filter(Boolean);
  const resolved = path.resolve(LOCAL_STORAGE_ROOT, ...safeParts);
  const rootResolved = path.resolve(LOCAL_STORAGE_ROOT);
  if (!resolved.startsWith(rootResolved)) {
    throw new Error("Geçersiz depolama yolu.");
  }
  return resolved;
}

async function listLocalRecursive(dir: string, baseRoot: string): Promise<StoredBlobItem[]> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const results: StoredBlobItem[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = await listLocalRecursive(full, baseRoot);
      results.push(...sub);
    } else if (entry.isFile()) {
      const stat = await fs.stat(full);
      const rel = path.relative(baseRoot, full).split(path.sep).join("/");
      results.push({
        pathname: rel,
        size: stat.size,
        uploadedAt: stat.mtime.toISOString(),
      });
    }
  }
  return results;
}

export async function storageListPrefix(prefix: string): Promise<StoredBlobItem[]> {
  if (isVercelBlobConfigured()) {
    const items: StoredBlobItem[] = [];
    let cursor: string | undefined = undefined;
    while (true) {
      const res: Awaited<ReturnType<typeof list>> = await list({
        prefix,
        cursor,
        limit: 1000,
      });
      for (const b of res.blobs) {
        items.push({
          pathname: b.pathname,
          size: b.size,
          uploadedAt: b.uploadedAt.toISOString(),
        });
      }
      if (!res.hasMore || !res.cursor) break;
      cursor = res.cursor;
    }
    return items;
  }

  const all = await listLocalRecursive(LOCAL_STORAGE_ROOT, LOCAL_STORAGE_ROOT);
  return all.filter((item) => item.pathname.startsWith(prefix));
}

export async function storagePut(
  blobPathname: string,
  data: Buffer | Uint8Array | string,
  contentType?: string
): Promise<void> {
  const buf = typeof data === "string" ? Buffer.from(data, "utf-8") : Buffer.from(data);

  if (isVercelBlobConfigured()) {
    const access = getBlobAccessMode();
    try {
      await put(blobPathname, buf, {
        access,
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: contentType || undefined,
      });
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // Fallback if store access type mismatches (e.g. private store vs public)
      if (msg.toLowerCase().includes("private") || msg.toLowerCase().includes("public") || msg.toLowerCase().includes("access")) {
        const altAccess = access === "public" ? "private" : "public";
        await put(blobPathname, buf, {
          access: altAccess,
          addRandomSuffix: false,
          allowOverwrite: true,
          contentType: contentType || undefined,
        });
        return;
      }
      throw err;
    }
  }

  const target = getLocalFilePath(blobPathname);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buf);
}

export async function storageGet(
  blobPathname: string
): Promise<{ buffer: Buffer; contentType: string } | null> {
  if (isVercelBlobConfigured()) {
    const access = getBlobAccessMode();
    let res = null;
    try {
      res = await get(blobPathname, { access, useCache: false });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes("private") || msg.toLowerCase().includes("public") || msg.toLowerCase().includes("access")) {
        const altAccess = access === "public" ? "private" : "public";
        res = await get(blobPathname, { access: altAccess, useCache: false });
      } else {
        throw err;
      }
    }
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    const reader = res.stream.getReader();
    const chunks: Uint8Array[] = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) chunks.push(value);
    }
    return {
      buffer: Buffer.concat(chunks),
      contentType: res.blob.contentType || guessMimeType(blobPathname),
    };
  }

  const target = getLocalFilePath(blobPathname);
  try {
    const buffer = await fs.readFile(target);
    return {
      buffer,
      contentType: guessMimeType(blobPathname),
    };
  } catch {
    return null;
  }
}

export async function storageDelete(blobPathnames: string[]): Promise<void> {
  if (blobPathnames.length === 0) return;

  if (isVercelBlobConfigured()) {
    await del(blobPathnames);
    return;
  }

  for (const p of blobPathnames) {
    const target = getLocalFilePath(p);
    try {
      await fs.unlink(target);
    } catch {
      // ignore if missing
    }
  }
}

export async function storageRename(fromPathname: string, toPathname: string): Promise<void> {
  if (fromPathname === toPathname) return;

  if (isVercelBlobConfigured()) {
    const access = getBlobAccessMode();
    try {
      await rename(fromPathname, toPathname, {
        access,
        addRandomSuffix: false,
        allowOverwrite: true,
      });
      return;
    } catch {
      // Fallback: read + put + del
      const existing = await storageGet(fromPathname);
      if (!existing) throw new Error("Taşınacak dosya bulunamadı.");
      await storagePut(toPathname, existing.buffer, existing.contentType);
      await storageDelete([fromPathname]);
      return;
    }
  }

  const src = getLocalFilePath(fromPathname);
  const dst = getLocalFilePath(toPathname);
  await fs.mkdir(path.dirname(dst), { recursive: true });
  await fs.rename(src, dst);
}

export function guessMimeType(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  switch (ext) {
    case "txt":
    case "md":
    case "log":
    case "csv":
      return "text/plain; charset=utf-8";
    case "json":
      return "application/json; charset=utf-8";
    case "pdf":
      return "application/pdf";
    case "png":
      return "image/png";
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}

export async function ensureDesktopInitialized(code: string): Promise<{
  items: StoredBlobItem[];
  settings: DesktopSettings;
  totalUsage: number;
}> {
  const prefix = `${code}/`;
  let items = await storageListPrefix(prefix);

  if (items.length === 0) {
    await Promise.all([
      storagePut(`${code}/Masaüstü/.klasor`, "", "text/plain"),
      storagePut(`${code}/Belgeler/.klasor`, "", "text/plain"),
      storagePut(`${code}/Resimler/.klasor`, "", "text/plain"),
      storagePut(`${code}/Belgeler/Merhaba.txt`, WELCOME_TEXT, "text/plain; charset=utf-8"),
      storagePut(
        `${code}/.ayarlar.json`,
        JSON.stringify(DEFAULT_SETTINGS, null, 2),
        "application/json"
      ),
    ]);
    items = await storageListPrefix(prefix);
  }

  let settings: DesktopSettings = { ...DEFAULT_SETTINGS };
  const settingsBlob = items.find((i) => i.pathname === `${code}/.ayarlar.json`);
  if (settingsBlob) {
    const raw = await storageGet(`${code}/.ayarlar.json`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw.buffer.toString("utf-8"));
        if (parsed && typeof parsed === "object") {
          settings = {
            wallpaper: typeof parsed.wallpaper === "string" ? parsed.wallpaper : DEFAULT_SETTINGS.wallpaper,
            theme: parsed.theme === "light" ? "light" : "dark",
          };
        }
      } catch {
        // fallback to defaults
      }
    }
  }

  const totalUsage = computeUserTotalUsage(code, items);
  return { items, settings, totalUsage };
}

export function computeUserTotalUsage(code: string, items: StoredBlobItem[]): number {
  const prefix = `${code}/`;
  let sum = 0;
  for (const item of items) {
    if (!item.pathname.startsWith(prefix)) continue;
    const rel = item.pathname.slice(prefix.length);
    if (rel === ".ayarlar.json" || rel.endsWith("/.klasor") || rel === ".klasor") {
      continue;
    }
    sum += item.size;
  }
  return sum;
}

export function buildFolderEntries(
  code: string,
  folderPath: string,
  items: StoredBlobItem[]
): FsEntry[] {
  const cleanFolder = sanitizeRelPath(folderPath);
  const fullPrefix = cleanFolder ? `${code}/${cleanFolder}/` : `${code}/`;

  const folderMap = new Map<string, FsEntry>();
  const files: FsEntry[] = [];

  for (const item of items) {
    if (!item.pathname.startsWith(fullPrefix)) continue;
    const rest = item.pathname.slice(fullPrefix.length);
    if (!rest) continue;

    // Hide root .ayarlar.json
    if (!cleanFolder && rest === ".ayarlar.json") continue;

    const parts = rest.split("/");
    if (parts.length === 1) {
      const fileName = parts[0];
      if (fileName === ".klasor") continue;
      const entryRelPath = cleanFolder ? `${cleanFolder}/${fileName}` : fileName;
      files.push({
        name: fileName,
        path: entryRelPath,
        type: "file",
        size: item.size,
        uploadedAt: item.uploadedAt,
      });
    } else {
      const subFolderName = parts[0];
      if (!subFolderName) continue;
      const subFolderPath = cleanFolder
        ? `${cleanFolder}/${subFolderName}`
        : subFolderName;
      const existing = folderMap.get(subFolderName);
      if (!existing) {
        folderMap.set(subFolderName, {
          name: subFolderName,
          path: subFolderPath,
          type: "folder",
          size: 0,
          uploadedAt: item.uploadedAt,
        });
      }
    }
  }

  const folders = Array.from(folderMap.values()).sort((a, b) =>
    a.name.localeCompare(b.name, "tr")
  );
  files.sort((a, b) => a.name.localeCompare(b.name, "tr"));

  return [...folders, ...files];
}

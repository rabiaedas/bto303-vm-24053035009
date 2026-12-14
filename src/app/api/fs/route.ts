import { NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import {
  validateDesktopCode,
  sanitizeRelPath,
  ensureDesktopInitialized,
  buildFolderEntries,
  storagePut,
  storageListPrefix,
  storageDelete,
  storageRename,
  computeUserTotalUsage,
  MAX_FILE_SIZE,
  MAX_DESKTOP_QUOTA,
} from "@/lib/storage";

export async function GET(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const code = validateDesktopCode(request.nextUrl.searchParams.get("code"));
    const folder = sanitizeRelPath(request.nextUrl.searchParams.get("folder"));
    const includeDesktop = request.nextUrl.searchParams.get("includeDesktop") === "1";

    const { items, settings, totalUsage } = await ensureDesktopInitialized(code);
    const entries = buildFolderEntries(code, folder, items);
    const desktopEntries = includeDesktop
      ? buildFolderEntries(code, "Masaüstü", items)
      : undefined;

    metric("fs.list", 1, { outcome: "success" });
    return Response.json({
      ok: true,
      code,
      folder,
      entries,
      desktopEntries,
      settings,
      totalUsage,
      maxQuota: MAX_DESKTOP_QUOTA,
      maxFileSize: MAX_FILE_SIZE,
    });
  } catch (err) {
    metric("fs.list", 1, { outcome: "error" });
    const message = err instanceof Error ? err.message : "Dosya listesi alınamadı.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  } finally {
    metric("fs.duration_ms", performance.now() - startedAt, { op: "list" });
  }
}

export async function POST(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const contentTypeHeader = request.headers.get("content-type") ?? "";

    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const code = validateDesktopCode(String(formData.get("code") ?? ""));
      const folder = sanitizeRelPath(String(formData.get("folder") ?? ""));
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return Response.json(
          { ok: false, error: "Yüklenecek geçerli bir dosya seçilmedi." },
          { status: 400 }
        );
      }

      const rawName = (String(formData.get("fileName") ?? "") || file.name).trim();
      if (!rawName || rawName.includes("/") || rawName.includes("\\") || rawName === ".klasor" || rawName === ".ayarlar.json") {
        return Response.json(
          { ok: false, error: "Geçersiz dosya adı." },
          { status: 400 }
        );
      }
      sanitizeRelPath(rawName);

      if (file.size > MAX_FILE_SIZE) {
        metric("fs.upload", 1, { outcome: "rejected_file_limit" });
        return Response.json(
          {
            ok: false,
            error: `Dosya boyutu çok büyük (${(file.size / (1024 * 1024)).toFixed(2)} MB). Dosya başına en fazla 3 MB yüklenebilir.`,
          },
          { status: 413 }
        );
      }

      const items = await storageListPrefix(`${code}/`);
      const targetRel = folder ? `${folder}/${rawName}` : rawName;
      const targetFull = `${code}/${targetRel}`;

      const existingFile = items.find((i) => i.pathname === targetFull);
      const currentUsage = computeUserTotalUsage(code, items);
      const projectedUsage = currentUsage - (existingFile?.size ?? 0) + file.size;

      if (projectedUsage > MAX_DESKTOP_QUOTA) {
        metric("fs.upload", 1, { outcome: "rejected_quota" });
        return Response.json(
          {
            ok: false,
            error: `Masaüstü toplam 20 MB depolama kotası aşılıyor (Mevcut: ${(currentUsage / (1024 * 1024)).toFixed(2)} MB, Yüklenen: ${(file.size / (1024 * 1024)).toFixed(2)} MB).`,
          },
          { status: 413 }
        );
      }

      const arrayBuf = await file.arrayBuffer();
      await storagePut(targetFull, Buffer.from(arrayBuf), file.type || undefined);

      metric("fs.upload", 1, { outcome: "success" });
      return Response.json({
        ok: true,
        path: targetRel,
        name: rawName,
        size: file.size,
        totalUsage: projectedUsage,
      });
    }

    // JSON actions: mkdir, writeText, rename
    const body = await request.json();
    const action = String(body.action ?? "");
    const code = validateDesktopCode(body.code);

    if (action === "mkdir") {
      const folderPath = sanitizeRelPath(body.path);
      if (!folderPath) {
        return Response.json(
          { ok: false, error: "Klasör adı boş olamaz." },
          { status: 400 }
        );
      }
      await storagePut(`${code}/${folderPath}/.klasor`, "", "text/plain");
      metric("fs.mkdir", 1, { outcome: "success" });
      return Response.json({ ok: true, path: folderPath });
    }

    if (action === "writeText") {
      const filePath = sanitizeRelPath(body.path);
      if (!filePath || filePath.endsWith(".klasor") || filePath === ".ayarlar.json") {
        return Response.json(
          { ok: false, error: "Geçersiz dosya yolu." },
          { status: 400 }
        );
      }
      const content = typeof body.content === "string" ? body.content : "";
      const buf = Buffer.from(content, "utf-8");

      if (buf.byteLength > MAX_FILE_SIZE) {
        return Response.json(
          { ok: false, error: "Dosya boyutu 3 MB sınırını aşıyor." },
          { status: 413 }
        );
      }

      const items = await storageListPrefix(`${code}/`);
      const targetFull = `${code}/${filePath}`;
      const existing = items.find((i) => i.pathname === targetFull);
      const currentUsage = computeUserTotalUsage(code, items);
      const projected = currentUsage - (existing?.size ?? 0) + buf.byteLength;

      if (projected > MAX_DESKTOP_QUOTA) {
        return Response.json(
          { ok: false, error: "Masaüstü 20 MB toplam depolama kotası aşılıyor." },
          { status: 413 }
        );
      }

      await storagePut(targetFull, buf, "text/plain; charset=utf-8");
      metric("fs.write_text", 1, { outcome: "success" });
      return Response.json({ ok: true, path: filePath, size: buf.byteLength, totalUsage: projected });
    }

    if (action === "rename") {
      const oldPath = sanitizeRelPath(body.oldPath);
      const newName = String(body.newName ?? "").trim();
      const entryType = body.type === "folder" ? "folder" : "file";

      if (!oldPath || !newName || newName.includes("/") || newName.includes("\\") || newName === "." || newName === "..") {
        return Response.json(
          { ok: false, error: "Geçersiz yeni ad." },
          { status: 400 }
        );
      }
      sanitizeRelPath(newName);

      const parentParts = oldPath.split("/");
      parentParts.pop();
      const parent = parentParts.join("/");
      const newPath = parent ? `${parent}/${newName}` : newName;

      if (newPath === oldPath) {
        return Response.json({ ok: true, newPath });
      }

      if (entryType === "file") {
        await storageRename(`${code}/${oldPath}`, `${code}/${newPath}`);
      } else {
        const oldPrefix = `${code}/${oldPath}/`;
        const subItems = await storageListPrefix(oldPrefix);
        if (subItems.length === 0) {
          await storagePut(`${code}/${newPath}/.klasor`, "", "text/plain");
        } else {
          for (const item of subItems) {
            const suffix = item.pathname.slice(oldPrefix.length);
            await storageRename(item.pathname, `${code}/${newPath}/${suffix}`);
          }
        }
      }

      metric("fs.rename", 1, { outcome: "success" });
      return Response.json({ ok: true, newPath });
    }

    return Response.json({ ok: false, error: "Bilinmeyen dosya işlemi." }, { status: 400 });
  } catch (err) {
    metric("fs.mutate", 1, { outcome: "error" });
    const message = err instanceof Error ? err.message : "İşlem sırasında hata oluştu.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  } finally {
    metric("fs.duration_ms", performance.now() - startedAt, { op: "post" });
  }
}

export async function DELETE(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const code = validateDesktopCode(body.code);
    const targetPath = sanitizeRelPath(body.path);
    const entryType = body.type === "folder" ? "folder" : "file";

    if (!targetPath) {
      return Response.json({ ok: false, error: "Silinecek yol belirtilmedi." }, { status: 400 });
    }

    if (entryType === "file") {
      await storageDelete([`${code}/${targetPath}`]);
    } else {
      const prefix = `${code}/${targetPath}/`;
      const subItems = await storageListPrefix(prefix);
      if (subItems.length > 0) {
        await storageDelete(subItems.map((i) => i.pathname));
      }
    }

    const remaining = await storageListPrefix(`${code}/`);
    const totalUsage = computeUserTotalUsage(code, remaining);

    metric("fs.delete", 1, { outcome: "success" });
    return Response.json({ ok: true, totalUsage });
  } catch (err) {
    metric("fs.delete", 1, { outcome: "error" });
    const message = err instanceof Error ? err.message : "Silme işlemi başarısız oldu.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  } finally {
    metric("fs.duration_ms", performance.now() - startedAt, { op: "delete" });
  }
}

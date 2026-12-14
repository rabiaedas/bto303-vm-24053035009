import { NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import {
  validateDesktopCode,
  sanitizeRelPath,
  storageGet,
  guessMimeType,
} from "@/lib/storage";

export async function GET(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const code = validateDesktopCode(request.nextUrl.searchParams.get("code"));
    const relPath = sanitizeRelPath(request.nextUrl.searchParams.get("path"));
    const isDownload = request.nextUrl.searchParams.get("download") === "1";

    if (!relPath || relPath === ".ayarlar.json" || relPath.endsWith("/.klasor")) {
      return Response.json({ ok: false, error: "Geçersiz dosya yolu." }, { status: 400 });
    }

    const result = await storageGet(`${code}/${relPath}`);
    if (!result) {
      metric("fs.download", 1, { outcome: "not_found" });
      return Response.json({ ok: false, error: "Dosya bulunamadı." }, { status: 404 });
    }

    const fileName = relPath.split("/").pop() || "dosya";
    const encodedName = encodeURIComponent(fileName);
    const contentType = result.contentType || guessMimeType(fileName);

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Content-Length": String(result.buffer.byteLength),
      "Cache-Control": "no-store",
    };

    if (isDownload) {
      headers["Content-Disposition"] = `attachment; filename*=UTF-8''${encodedName}`;
    } else {
      headers["Content-Disposition"] = `inline; filename*=UTF-8''${encodedName}`;
    }

    metric("fs.download", 1, { outcome: "success" });
    return new Response(new Uint8Array(result.buffer), {
      status: 200,
      headers,
    });
  } catch (err) {
    metric("fs.download", 1, { outcome: "error" });
    const message = err instanceof Error ? err.message : "Dosya okunamadı.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  } finally {
    metric("fs.duration_ms", performance.now() - startedAt, { op: "download" });
  }
}

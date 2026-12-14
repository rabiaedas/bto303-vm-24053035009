import { NextRequest } from "next/server";
import { metric } from "@vercel/functions";
import {
  validateDesktopCode,
  ensureDesktopInitialized,
  storagePut,
  DEFAULT_SETTINGS,
  DesktopSettings,
} from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const code = validateDesktopCode(request.nextUrl.searchParams.get("code"));
    const { settings } = await ensureDesktopInitialized(code);
    return Response.json({ ok: true, settings });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ayarlar okunamadı.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function PUT(request: NextRequest) {
  const startedAt = performance.now();
  try {
    const body = await request.json();
    const code = validateDesktopCode(body.code);
    const { settings: existing } = await ensureDesktopInitialized(code);

    const updated: DesktopSettings = {
      wallpaper:
        typeof body.wallpaper === "string" && body.wallpaper.trim()
          ? body.wallpaper.trim()
          : existing.wallpaper || DEFAULT_SETTINGS.wallpaper,
      theme:
        body.theme === "light" || body.theme === "dark"
          ? body.theme
          : existing.theme || DEFAULT_SETTINGS.theme,
    };

    await storagePut(
      `${code}/.ayarlar.json`,
      JSON.stringify(updated, null, 2),
      "application/json"
    );

    metric("fs.settings_save", 1, { outcome: "success" });
    return Response.json({ ok: true, settings: updated });
  } catch (err) {
    metric("fs.settings_save", 1, { outcome: "error" });
    const message = err instanceof Error ? err.message : "Ayarlar kaydedilemedi.";
    return Response.json({ ok: false, error: message }, { status: 400 });
  } finally {
    metric("fs.duration_ms", performance.now() - startedAt, { op: "settings" });
  }
}

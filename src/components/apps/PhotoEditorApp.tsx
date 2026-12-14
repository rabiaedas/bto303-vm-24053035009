"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Upload,
  RotateCw,
  Crop,
  Download,
  CloudUpload,
  Sparkles,
  RefreshCcw,
  FolderOpen,
} from "lucide-react";
import { AppComponentProps, FsEntryClient } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

type CropPreset = "none" | "1:1" | "16:9" | "4:3";

export function PhotoEditorApp({ payload }: AppComponentProps) {
  const {
    desktopCode,
    theme,
    uploadFileToCloud,
    readFileBlobFromCloud,
    addToast,
  } = useOS();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  const [fileName, setFileName] = useState<string>("duzenlenen-gorsel.png");
  const [hasImage, setHasImage] = useState<boolean>(false);
  const [rotation, setRotation] = useState<number>(0); // 0, 90, 180, 270
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [saturate, setSaturate] = useState<number>(100);
  const [grayscale, setGrayscale] = useState<number>(0);
  const [sepia, setSepia] = useState<number>(0);
  const [cropPreset, setCropPreset] = useState<CropPreset>("none");
  const [savingCloud, setSavingCloud] = useState<boolean>(false);

  // Cloud image picker state
  const [cloudPickerOpen, setCloudPickerOpen] = useState<boolean>(false);
  const [cloudImages, setCloudImages] = useState<FsEntryClient[]>([]);

  const isDark = theme === "dark";

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = sourceImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Determine crop source region from original image
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth || img.width;
    let sh = img.naturalHeight || img.height;

    if (cropPreset !== "none") {
      let targetRatio = 1;
      if (cropPreset === "16:9") targetRatio = 16 / 9;
      if (cropPreset === "4:3") targetRatio = 4 / 3;

      const currentRatio = sw / sh;
      if (currentRatio > targetRatio) {
        const newW = Math.round(sh * targetRatio);
        sx = Math.round((sw - newW) / 2);
        sw = newW;
      } else {
        const newH = Math.round(sw / targetRatio);
        sy = Math.round((sh - newH) / 2);
        sh = newH;
      }
    }

    // Scale down very large images slightly to ensure exported blob stays under 3MB limit cleanly
    const maxDim = 1600;
    let outW = sw;
    let outH = sh;
    if (outW > maxDim || outH > maxDim) {
      const ratio = Math.min(maxDim / outW, maxDim / outH);
      outW = Math.round(outW * ratio);
      outH = Math.round(outH * ratio);
    }

    const isRotated90 = rotation % 180 !== 0;
    canvas.width = isRotated90 ? outH : outW;
    canvas.height = isRotated90 ? outW : outH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%)`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, sx, sy, sw, sh, -outW / 2, -outH / 2, outW, outH);
    ctx.restore();
  }, [rotation, brightness, contrast, saturate, grayscale, sepia, cropPreset]);

  useEffect(() => {
    if (hasImage) {
      renderCanvas();
    }
  }, [hasImage, renderCanvas]);

  const loadImageFromDataUrl = useCallback((dataUrl: string, name: string) => {
    const img = new Image();
    img.onload = () => {
      sourceImageRef.current = img;
      setFileName(name.replace(/\.[^.]+$/, "") + "-duzenlendi.png");
      setRotation(0);
      setBrightness(100);
      setContrast(100);
      setSaturate(100);
      setGrayscale(0);
      setSepia(0);
      setCropPreset("none");
      setHasImage(true);
    };
    img.src = dataUrl;
  }, []);

  // Load sample built-in vector/canvas artwork so user can test immediately or upload a real file
  const loadSamplePhoto = useCallback(() => {
    const temp = document.createElement("canvas");
    temp.width = 960;
    temp.height = 600;
    const tctx = temp.getContext("2d");
    if (!tctx) return;

    const grad = tctx.createLinearGradient(0, 0, 960, 600);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.45, "#0284c7");
    grad.addColorStop(1, "#f97316");
    tctx.fillStyle = grad;
    tctx.fillRect(0, 0, 960, 600);

    // Sun
    tctx.fillStyle = "#fde047";
    tctx.beginPath();
    tctx.arc(700, 190, 85, 0, Math.PI * 2);
    tctx.fill();

    // Mountains
    tctx.fillStyle = "#1e293b";
    tctx.beginPath();
    tctx.moveTo(0, 600);
    tctx.lineTo(280, 270);
    tctx.lineTo(560, 600);
    tctx.closePath();
    tctx.fill();

    tctx.fillStyle = "#0f172a";
    tctx.beginPath();
    tctx.moveTo(320, 600);
    tctx.lineTo(650, 230);
    tctx.lineTo(960, 600);
    tctx.closePath();
    tctx.fill();

    tctx.fillStyle = "rgba(255,255,255,0.85)";
    tctx.font = "bold 28px sans-serif";
    tctx.fillText("BulutOS Örnek Manzara", 44, 62);

    loadImageFromDataUrl(temp.toDataURL("image/png"), "ornek-manzara.png");
  }, [loadImageFromDataUrl]);

  // Open file passed from File Explorer / Desktop double click
  useEffect(() => {
    if (payload?.filePath) {
      readFileBlobFromCloud(payload.filePath).then((res) => {
        if (res.ok && res.blob) {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              loadImageFromDataUrl(
                reader.result,
                payload.fileName || "bulut-gorsel.png"
              );
            }
          };
          reader.readAsDataURL(res.blob);
        }
      });
    }
  }, [payload?.filePath, payload?.fileName, readFileBlobFromCloud, loadImageFromDataUrl]);

  const handleLocalFileChange = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        loadImageFromDataUrl(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const exportCanvasBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) return resolve(null);
      canvas.toBlob((b) => resolve(b), "image/jpeg", 0.9);
    });
  };

  const handleDownload = async () => {
    const blob = await exportCanvasBlob();
    if (!blob) return;
    const outName = fileName.replace(/\.[^.]+$/, "") + ".jpg";
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = outName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    addToast(`"${outName}" cihazınıza indirildi (sunucuya gitmeden işlendi).`, "success");
  };

  const handleSaveToCloudPictures = async () => {
    const blob = await exportCanvasBlob();
    if (!blob) return;
    const outName = (fileName.trim() || "gorsel").replace(/\.[^.]+$/, "") + ".jpg";
    setSavingCloud(true);
    const res = await uploadFileToCloud("Resimler", blob, outName);
    setSavingCloud(false);
    if (res.ok) {
      addToast(`"${outName}" uzak Resimler klasörüne kaydedildi!`, "success");
    }
  };

  const openCloudImagePicker = async () => {
    if (!desktopCode) return;
    setCloudPickerOpen(true);
    try {
      const res = await fetch(
        `/api/fs?code=${encodeURIComponent(desktopCode)}&folder=${encodeURIComponent("Resimler")}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setCloudImages(
          (data.entries || []).filter((e: FsEntryClient) => e.type === "file")
        );
      }
    } catch {
      // ignore
    }
  };

  const resetFilters = () => {
    setRotation(0);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setGrayscale(0);
    setSepia(0);
    setCropPreset("none");
  };

  return (
    <div className="h-full flex flex-col text-xs select-none relative">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLocalFileChange(f);
        }}
      />

      {/* Top Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b ${
          isDark ? "border-white/10 bg-slate-900/50" : "border-slate-200 bg-slate-50"
        }`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Fotoğraf Aç</span>
          </button>

          <button
            type="button"
            onClick={openCloudImagePicker}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>Resimler&apos;den Aç</span>
          </button>

          <button
            type="button"
            onClick={loadSamplePhoto}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Örnek Görsel</span>
          </button>
        </div>

        {hasImage && (
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className={`w-44 px-2.5 py-1.5 rounded-lg border text-xs font-mono ${
                isDark
                  ? "bg-slate-950 border-white/15 text-white"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            />
            <button
              type="button"
              onClick={handleDownload}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                isDark
                  ? "border-white/15 hover:bg-white/10"
                  : "border-slate-300 hover:bg-slate-200"
              }`}
            >
              <Download className="w-3.5 h-3.5 text-sky-400" />
              <span>İndir</span>
            </button>
            <button
              type="button"
              onClick={handleSaveToCloudPictures}
              disabled={savingCloud}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingCloud ? "Kaydediliyor..." : "Resimler'e Kaydet"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Editor Workspace */}
      <div className="flex-1 min-h-0 flex">
        {/* Canvas Preview Area */}
        <div
          className={`flex-1 min-w-0 flex items-center justify-center p-4 overflow-auto ${
            isDark ? "bg-slate-950/70" : "bg-slate-200/70"
          }`}
        >
          {!hasImage ? (
            <div className="text-center max-w-sm space-y-3 opacity-80">
              <div className="text-sm font-bold">
                Tarayıcı İçi Fotoğraf Editörü (Canvas API)
              </div>
              <p className="text-xs opacity-75 leading-relaxed">
                Fotoğraflarınız sunucuya gönderilmeden tamamıyla tarayıcınızda işlenir.
                Kırpma, döndürme, parlaklık ve renk filtreleri uygulayıp cihazınıza
                indirebilir ya da buluttaki <strong>Resimler</strong> klasörüne kaydedebilirsiniz.
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-sky-500 text-white font-semibold cursor-pointer"
                >
                  Bilgisayardan Seç
                </button>
                <button
                  type="button"
                  onClick={loadSamplePhoto}
                  className="px-4 py-2 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-300 font-semibold cursor-pointer"
                >
                  Örnek Aç
                </button>
              </div>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl border border-white/10"
            />
          )}
        </div>

        {/* Right Controls Panel */}
        <div
          className={`w-64 shrink-0 border-l p-3.5 overflow-y-auto space-y-4 ${
            isDark ? "border-white/10 bg-slate-900/60" : "border-slate-200 bg-slate-50"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold">Düzenleme Araçları</span>
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasImage}
              className="flex items-center gap-1 text-[11px] text-sky-400 hover:underline disabled:opacity-40 cursor-pointer"
            >
              <RefreshCcw className="w-3 h-3" />
              <span>Sıfırla</span>
            </button>
          </div>

          {/* Rotate & Crop */}
          <div className="space-y-2">
            <div className="text-[11px] font-semibold opacity-75">Döndür & Kırp</div>
            <button
              type="button"
              disabled={!hasImage}
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className={`w-full flex items-center justify-center gap-2 py-2 rounded-xl border font-medium transition cursor-pointer disabled:opacity-40 ${
                isDark
                  ? "border-white/15 hover:bg-white/10"
                  : "border-slate-300 hover:bg-slate-200"
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 text-sky-400" />
              <span>90° Sağa Döndür ({rotation}°)</span>
            </button>

            <div className="grid grid-cols-4 gap-1 pt-1">
              {(["none", "1:1", "16:9", "4:3"] as CropPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={!hasImage}
                  onClick={() => setCropPreset(preset)}
                  className={`py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-0.5 cursor-pointer disabled:opacity-40 ${
                    cropPreset === preset
                      ? "bg-sky-500 border-sky-400 text-white"
                      : isDark
                      ? "border-white/10 hover:bg-white/10"
                      : "border-slate-300 hover:bg-slate-200"
                  }`}
                >
                  {preset === "none" ? (
                    <>
                      <Crop className="w-3 h-3" />
                      <span>Tam</span>
                    </>
                  ) : (
                    preset
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Parlaklık</span>
                <span className="font-mono">{brightness}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={200}
                value={brightness}
                disabled={!hasImage}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Kontrast</span>
                <span className="font-mono">{contrast}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={200}
                value={contrast}
                disabled={!hasImage}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Doygunluk</span>
                <span className="font-mono">{saturate}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={220}
                value={saturate}
                disabled={!hasImage}
                onChange={(e) => setSaturate(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Siyah-Beyaz (Grayscale)</span>
                <span className="font-mono">{grayscale}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={grayscale}
                disabled={!hasImage}
                onChange={(e) => setGrayscale(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span>Sepya (Nostalji)</span>
                <span className="font-mono">{sepia}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sepia}
                disabled={!hasImage}
                onChange={(e) => setSepia(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Cloud Pictures Modal */}
      {cloudPickerOpen && (
        <div
          onClick={() => setCloudPickerOpen(false)}
          className="absolute inset-0 z-30 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-2xl border p-4 shadow-2xl ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <div className="font-bold text-xs mb-2.5">
              Bulut Resimler Klasöründen Seç
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1 mb-3">
              {cloudImages.length === 0 ? (
                <div className="py-6 text-center opacity-60">
                  Resimler klasöründe henüz görsel yok.
                </div>
              ) : (
                cloudImages.map((img) => (
                  <button
                    key={img.path}
                    type="button"
                    onClick={async () => {
                      const res = await readFileBlobFromCloud(img.path);
                      if (res.ok && res.blob) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === "string") {
                            loadImageFromDataUrl(reader.result, img.name);
                            setCloudPickerOpen(false);
                          }
                        };
                        reader.readAsDataURL(res.blob);
                      }
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-slate-100"
                    }`}
                  >
                    🖼️ {img.name}
                  </button>
                ))
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCloudPickerOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 text-xs cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

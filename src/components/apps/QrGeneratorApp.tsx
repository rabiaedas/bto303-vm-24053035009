"use client";

import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import { Download, CloudUpload } from "lucide-react";
import { useOS } from "@/context/OSContext";

export function QrGeneratorApp() {
  const { theme, uploadFileToCloud, addToast } = useOS();
  const isDark = theme === "dark";

  const [text, setText] = useState("https://vercel.com");
  const [fgColor, setFgColor] = useState("#0f172a");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [dataUrl, setDataUrl] = useState<string>("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const val = text.trim() || "BulutOS";
    QRCode.toDataURL(val, {
      width: 320,
      margin: 2,
      color: { dark: fgColor, light: bgColor },
    })
      .then((url) => setDataUrl(url))
      .catch(() => setDataUrl(""));
  }, [text, fgColor, bgColor]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "qr-kod.png";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleSaveCloud = async () => {
    if (!dataUrl) return;
    setSaving(true);
    const resFetch = await fetch(dataUrl);
    const blob = await resFetch.blob();
    const res = await uploadFileToCloud("Resimler", blob, `qr-${Date.now()}.png`);
    setSaving(false);
    if (res.ok) {
      addToast("QR Kod görseli bulut Resimler klasörüne kaydedildi.", "success");
    }
  };

  return (
    <div className="h-full flex flex-col p-4 gap-4 text-xs select-none">
      <div>
        <label className="block font-semibold mb-1.5">
          QR Koda Dönüştürülecek Metin veya Bağlantı
        </label>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="URL veya metin girin..."
          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${
            isDark
              ? "bg-slate-950 border-white/15 text-white focus:border-sky-400"
              : "bg-white border-slate-300 text-slate-900 focus:border-sky-500"
          }`}
        />
      </div>

      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2">
          <span>Çizgi Rengi:</span>
          <input
            type="color"
            value={fgColor}
            onChange={(e) => setFgColor(e.target.value)}
            className="w-7 h-7 rounded cursor-pointer border-0"
          />
        </label>
        <label className="flex items-center gap-2">
          <span>Arka Plan:</span>
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="w-7 h-7 rounded cursor-pointer border-0"
          />
        </label>
      </div>

      <div
        className={`flex-1 min-h-0 rounded-2xl border flex flex-col items-center justify-center p-4 ${
          isDark ? "bg-slate-950/50 border-white/10" : "bg-slate-100 border-slate-200"
        }`}
      >
        {dataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={dataUrl}
            alt="Üretilen QR Kod"
            className="w-48 h-48 rounded-xl shadow-lg object-contain"
          />
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={handleDownload}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl border font-semibold cursor-pointer ${
            isDark
              ? "border-white/15 hover:bg-white/10"
              : "border-slate-300 hover:bg-slate-200"
          }`}
        >
          <Download className="w-3.5 h-3.5 text-sky-400" />
          <span>PNG İndir</span>
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveCloud}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold cursor-pointer"
        >
          <CloudUpload className="w-3.5 h-3.5" />
          <span>{saving ? "Kaydediliyor..." : "Resimler'e Kaydet"}</span>
        </button>
      </div>
    </div>
  );
}

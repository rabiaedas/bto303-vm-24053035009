"use client";

import React, { useState, useRef, useEffect } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import {
  Files,
  Scissors,
  Upload,
  Trash2,
  Download,
  CloudUpload,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { AppComponentProps, formatBytes } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

interface LoadedPdfItem {
  id: string;
  name: string;
  bytes: Uint8Array;
  pageCount: number;
}

export function PdfToolApp({ payload }: AppComponentProps) {
  const { theme, uploadFileToCloud, readFileBlobFromCloud, addToast } = useOS();
  const isDark = theme === "dark";

  const [mode, setMode] = useState<"merge" | "split">("merge");
  const [pdfList, setPdfList] = useState<LoadedPdfItem[]>([]);
  const [splitTarget, setSplitTarget] = useState<LoadedPdfItem | null>(null);
  const [pageRange, setPageRange] = useState<string>("1-2");
  const [outputBytes, setOutputBytes] = useState<Uint8Array | null>(null);
  const [outputName, setOutputName] = useState<string>("birlesmis-belge.pdf");
  const [outputPageCount, setOutputPageCount] = useState<number>(0);
  const [processing, setProcessing] = useState<boolean>(false);
  const [savingCloud, setSavingCloud] = useState<boolean>(false);

  const mergeInputRef = useRef<HTMLInputElement>(null);
  const splitInputRef = useRef<HTMLInputElement>(null);

  const parsePdfBytes = async (
    name: string,
    bytes: Uint8Array
  ): Promise<LoadedPdfItem | null> => {
    try {
      const doc = await PDFDocument.load(bytes);
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        bytes,
        pageCount: doc.getPageCount(),
      };
    } catch {
      addToast(`"${name}" geçerli veya şifresiz bir PDF olarak okunamadı.`, "error");
      return null;
    }
  };

  // Load PDF if launched from File Explorer / Desktop
  useEffect(() => {
    if (payload?.filePath) {
      readFileBlobFromCloud(payload.filePath).then(async (res) => {
        if (res.ok && res.blob) {
          const buf = new Uint8Array(await res.blob.arrayBuffer());
          const item = await parsePdfBytes(
            payload.fileName || "belge.pdf",
            buf
          );
          if (item) {
            setPdfList([item]);
            setSplitTarget(item);
            setPageRange(`1-${Math.max(1, item.pageCount)}`);
          }
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload?.filePath]);

  const handleAddMergeFiles = async (files: FileList) => {
    const added: LoadedPdfItem[] = [];
    for (const f of Array.from(files)) {
      const buf = new Uint8Array(await f.arrayBuffer());
      const parsed = await parsePdfBytes(f.name, buf);
      if (parsed) added.push(parsed);
    }
    if (added.length > 0) {
      setPdfList((prev) => [...prev, ...added]);
      setOutputBytes(null);
    }
  };

  const handleSelectSplitFile = async (f: File) => {
    const buf = new Uint8Array(await f.arrayBuffer());
    const parsed = await parsePdfBytes(f.name, buf);
    if (parsed) {
      setSplitTarget(parsed);
      setPageRange(`1-${Math.min(2, parsed.pageCount)}`);
      setOutputName(f.name.replace(/\.pdf$/i, "") + "-bolunmus.pdf");
      setOutputBytes(null);
    }
  };

  // Generate 2 real multi-page sample PDFs right in browser via pdf-lib for instant verification
  const generateSamplePdfs = async () => {
    const createSample = async (title: string, pages: number, color: [number, number, number]) => {
      const doc = await PDFDocument.create();
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      for (let i = 1; i <= pages; i++) {
        const page = doc.addPage([595, 842]);
        page.drawRectangle({
          x: 40,
          y: 720,
          width: 515,
          height: 70,
          color: rgb(color[0], color[1], color[2]),
        });
        page.drawText(`${title} - Sayfa ${i} / ${pages}`, {
          x: 60,
          y: 748,
          size: 20,
          font,
          color: rgb(1, 1, 1),
        });
        page.drawText(
          "Bu PDF belgesi BulutOS tarayici ici pdf-lib motoru ile olusturulmustur.",
          {
            x: 50,
            y: 660,
            size: 13,
            font,
            color: rgb(0.15, 0.2, 0.28),
          }
        );
      }
      return await doc.save();
    };

    const bytesA = await createSample("Ders Notlari Bolum 1", 2, [0.05, 0.52, 0.8]);
    const bytesB = await createSample("Laboratuvar Raporu Bolum 2", 3, [0.06, 0.65, 0.48]);

    const itemA = await parsePdfBytes("Ders-Notlari-1.pdf", bytesA);
    const itemB = await parsePdfBytes("Lab-Raporu-2.pdf", bytesB);

    if (itemA && itemB) {
      if (mode === "merge") {
        setPdfList([itemA, itemB]);
        setOutputName("Birlesmis-Rapor.pdf");
      } else {
        setSplitTarget(itemB);
        setPageRange("1-2");
        setOutputName("Lab-Raporu-Sayfa-1-2.pdf");
      }
      setOutputBytes(null);
      addToast("Örnek çok sayfalı PDF belgeleri tarayıcıda hazırlandı.", "info");
    }
  };

  const runMerge = async () => {
    if (pdfList.length < 2) {
      addToast("Birleştirmek için en az 2 PDF dosyası ekleyin.", "error");
      return;
    }
    setProcessing(true);
    try {
      const merged = await PDFDocument.create();
      for (const item of pdfList) {
        const src = await PDFDocument.load(item.bytes);
        const copiedPages = await merged.copyPages(src, src.getPageIndices());
        copiedPages.forEach((p) => merged.addPage(p));
      }
      const saved = await merged.save();
      setOutputBytes(saved);
      setOutputPageCount(merged.getPageCount());
      if (!outputName.toLowerCase().endsWith(".pdf")) {
        setOutputName((n) => `${n}.pdf`);
      }
      addToast(
        `${pdfList.length} PDF tarayıcıda birleştirildi (${merged.getPageCount()} sayfa).`,
        "success"
      );
    } catch {
      addToast("PDF birleştirme sırasında hata oluştu.", "error");
    } finally {
      setProcessing(false);
    }
  };

  const parseRangeIndices = (rangeStr: string, maxPage: number): number[] => {
    const indices: number[] = [];
    const parts = rangeStr.split(",").map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.includes("-")) {
        const [aStr, bStr] = part.split("-").map((s) => s.trim());
        const start = parseInt(aStr, 10);
        const end = parseInt(bStr, 10);
        if (isNaN(start) || isNaN(end) || start < 1 || end > maxPage || start > end) {
          throw new Error(`Geçersiz sayfa aralığı: "${part}" (1 ile ${maxPage} arası olmalı)`);
        }
        for (let p = start; p <= end; p++) {
          if (!indices.includes(p - 1)) indices.push(p - 1);
        }
      } else {
        const num = parseInt(part, 10);
        if (isNaN(num) || num < 1 || num > maxPage) {
          throw new Error(`Geçersiz sayfa numarası: "${part}" (1 ile ${maxPage} arası olmalı)`);
        }
        if (!indices.includes(num - 1)) indices.push(num - 1);
      }
    }
    if (indices.length === 0) throw new Error("En az bir sayfa seçmelisiniz.");
    return indices;
  };

  const runSplit = async () => {
    if (!splitTarget) {
      addToast("Lütfen bölünecek bir PDF dosyası seçin.", "error");
      return;
    }
    setProcessing(true);
    try {
      const pageIndices = parseRangeIndices(pageRange, splitTarget.pageCount);
      const src = await PDFDocument.load(splitTarget.bytes);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, pageIndices);
      copied.forEach((p) => outDoc.addPage(p));
      const saved = await outDoc.save();
      setOutputBytes(saved);
      setOutputPageCount(outDoc.getPageCount());
      addToast(
        `Seçilen ${outDoc.getPageCount()} sayfa ayrı bir PDF olarak ayrıldı.`,
        "success"
      );
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "PDF bölme işlemi başarısız.",
        "error"
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadResult = () => {
    if (!outputBytes) return;
    const finalName = outputName.trim().endsWith(".pdf")
      ? outputName.trim()
      : `${outputName.trim() || "sonuc"}.pdf`;
    const blob = new Blob([new Uint8Array(outputBytes)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = finalName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSaveToCloudDocs = async () => {
    if (!outputBytes) return;
    const finalName = outputName.trim().endsWith(".pdf")
      ? outputName.trim()
      : `${outputName.trim() || "sonuc"}.pdf`;
    const blob = new Blob([new Uint8Array(outputBytes)], { type: "application/pdf" });
    setSavingCloud(true);
    const res = await uploadFileToCloud("Belgeler", blob, finalName);
    setSavingCloud(false);
    if (res.ok) {
      addToast(`"${finalName}" uzak Belgeler klasörüne kaydedildi!`, "success");
    }
  };

  return (
    <div className="h-full flex flex-col p-4 gap-3 text-xs select-none">
      <input
        ref={mergeInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleAddMergeFiles(e.target.files);
        }}
      />
      <input
        ref={splitInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSelectSplitFile(f);
        }}
      />

      {/* Mode Switcher + Sample Generator */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div
          className={`inline-flex p-1 rounded-xl border ${
            isDark ? "bg-slate-950/60 border-white/10" : "bg-slate-100 border-slate-200"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMode("merge");
              setOutputBytes(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              mode === "merge"
                ? "bg-sky-500 text-white"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <Files className="w-3.5 h-3.5" />
            <span>PDF Birleştir</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("split");
              setOutputBytes(null);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
              mode === "split"
                ? "bg-sky-500 text-white"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>PDF Sayfa Ayır (Böl)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={generateSamplePdfs}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-medium cursor-pointer ${
            isDark
              ? "border-purple-400/35 bg-purple-500/15 text-purple-200 hover:bg-purple-500/25"
              : "border-purple-400 bg-purple-50 text-purple-800 hover:bg-purple-100"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Örnek PDF&apos;ler Yükle</span>
        </button>
      </div>

      {/* Mode Workspace */}
      {mode === "merge" ? (
        <div
          className={`flex-1 min-h-0 rounded-2xl border p-3.5 flex flex-col gap-3 ${
            isDark ? "bg-slate-950/45 border-white/10" : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-bold">Birleştirilecek PDF Dosyaları</div>
              <div className="text-[11px] opacity-70">
                Dosyalar `pdf-lib` ile sunucuya çıkmadan doğrudan tarayıcı belleğinde birleştirilir.
              </div>
            </div>
            <button
              type="button"
              onClick={() => mergeInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-semibold cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>PDF Ekle</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5">
            {pdfList.length === 0 ? (
              <div className="h-full flex items-center justify-center opacity-60 text-center py-8">
                Henüz PDF seçilmedi. &quot;PDF Ekle&quot; veya &quot;Örnek PDF&apos;ler Yükle&quot; ile başlayın.
              </div>
            ) : (
              pdfList.map((item, idx) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                    isDark
                      ? "bg-slate-900/80 border-white/10"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-rose-500/20 text-rose-400 font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.name}</div>
                      <div className="text-[10px] opacity-65">
                        {item.pageCount} sayfa • {formatBytes(item.bytes.byteLength)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPdfList((prev) => prev.filter((p) => p.id !== item.id))
                    }
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={pdfList.length < 2 || processing}
              onClick={runMerge}
              className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 text-white font-semibold cursor-pointer"
            >
              {processing ? "Birleştiriliyor..." : `${pdfList.length} PDF Dosyasını Birleştir`}
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`flex-1 min-h-0 rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
            isDark ? "bg-slate-950/45 border-white/10" : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-bold">Sayfa Aralığı Ayırma (PDF Böl)</div>
                <div className="text-[11px] opacity-70">
                  Bir PDF seçin ve ayırmak istediğiniz sayfaları yazın (Örn: 1-2 veya 1,3).
                </div>
              </div>
              <button
                type="button"
                onClick={() => splitInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-semibold cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>PDF Seç</span>
              </button>
            </div>

            {splitTarget ? (
              <div
                className={`p-3 rounded-xl border ${
                  isDark ? "bg-slate-900 border-white/10" : "bg-white border-slate-200"
                }`}
              >
                <div className="font-semibold mb-1">{splitTarget.name}</div>
                <div className="text-[11px] opacity-70 mb-3">
                  Toplam Sayfa: <strong>{splitTarget.pageCount}</strong> • Boyut:{" "}
                  {formatBytes(splitTarget.bytes.byteLength)}
                </div>

                <label className="block text-[11px] font-semibold mb-1">
                  Ayrılacak Sayfa Aralığı (1 – {splitTarget.pageCount})
                </label>
                <input
                  type="text"
                  value={pageRange}
                  onChange={(e) => setPageRange(e.target.value)}
                  placeholder="Örn: 1-2 veya 1,3"
                  className={`w-full px-3 py-2 rounded-xl border font-mono text-xs ${
                    isDark
                      ? "bg-slate-950 border-white/15 text-white"
                      : "bg-slate-100 border-slate-300 text-slate-900"
                  }`}
                />
              </div>
            ) : (
              <div className="py-10 text-center opacity-60">
                Henüz PDF seçilmedi. &quot;PDF Seç&quot; veya &quot;Örnek PDF&apos;ler Yükle&quot; düğmesini kullanın.
              </div>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!splitTarget || processing}
              onClick={runSplit}
              className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 text-white font-semibold cursor-pointer"
            >
              {processing ? "İşleniyor..." : "Seçili Sayfaları Yeni PDF Yap"}
            </button>
          </div>
        </div>
      )}

      {/* Output Bar: Download or Save to Cloud Belgeler */}
      {outputBytes && (
        <div
          className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2 shrink-0 ${
            isDark
              ? "bg-emerald-950/40 border-emerald-500/35"
              : "bg-emerald-50 border-emerald-300"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="font-bold">
                Hazır ({outputPageCount} sayfa • {formatBytes(outputBytes.byteLength)})
              </div>
              <input
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className={`mt-1 px-2 py-1 rounded border font-mono text-xs ${
                  isDark
                    ? "bg-slate-950 border-white/15 text-white"
                    : "bg-white border-slate-300 text-slate-900"
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadResult}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                isDark
                  ? "border-white/20 bg-slate-900 hover:bg-slate-800 text-white"
                  : "border-slate-300 bg-white hover:bg-slate-100 text-slate-900"
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>İndir</span>
            </button>

            <button
              type="button"
              disabled={savingCloud}
              onClick={handleSaveToCloudDocs}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold cursor-pointer"
            >
              <CloudUpload className="w-3.5 h-3.5" />
              <span>{savingCloud ? "Kaydediliyor..." : "Belgeler'e Kaydet"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

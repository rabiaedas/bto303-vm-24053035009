"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Save, FolderOpen, FilePlus, Download } from "lucide-react";
import { AppComponentProps, FsEntryClient } from "@/lib/os-types";
import { useOS } from "@/context/OSContext";

export function NotepadApp({ windowId, payload }: AppComponentProps) {
  const {
    desktopCode,
    theme,
    saveTextToCloud,
    readFileTextFromCloud,
    updateWindowTitle,
    addToast,
  } = useOS();

  const [content, setContent] = useState<string>("");
  const [currentPath, setCurrentPath] = useState<string>(
    payload?.filePath || "Belgeler/notlar.txt"
  );
  const [saving, setSaving] = useState<boolean>(false);
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerFolder, setPickerFolder] = useState<string>("Belgeler");
  const [pickerFiles, setPickerFiles] = useState<FsEntryClient[]>([]);

  const isDark = theme === "dark";

  useEffect(() => {
    if (payload?.filePath) {
      readFileTextFromCloud(payload.filePath).then((res) => {
        if (res.ok && typeof res.text === "string") {
          setContent(res.text);
          setCurrentPath(payload.filePath!);
          updateWindowTitle(windowId, `Not Defteri — ${payload.filePath}`);
        }
      });
    }
  }, [payload?.filePath, readFileTextFromCloud, updateWindowTitle, windowId]);

  const loadPickerFolder = useCallback(
    async (folder: string) => {
      if (!desktopCode) return;
      try {
        const res = await fetch(
          `/api/fs?code=${encodeURIComponent(desktopCode)}&folder=${encodeURIComponent(folder)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok && data.ok) {
          setPickerFiles(data.entries || []);
        }
      } catch {
        // ignore
      }
    },
    [desktopCode]
  );

  const handleSave = async () => {
    const cleanPath = currentPath.trim();
    if (!cleanPath) {
      addToast("Lütfen kaydedilecek bir dosya yolu girin.", "error");
      return;
    }
    setSaving(true);
    const res = await saveTextToCloud(cleanPath, content);
    setSaving(false);
    if (res.ok) {
      updateWindowTitle(windowId, `Not Defteri — ${cleanPath}`);
      addToast(`"${cleanPath}" bulut dosya sistemine kaydedildi.`, "success");
    }
  };

  const handleDownloadLocal = () => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = currentPath.split("/").pop() || "notlar.txt";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full flex flex-col text-xs relative">
      {/* Toolbar */}
      <div
        className={`flex flex-wrap items-center gap-2 px-3 py-2 border-b ${
          isDark ? "border-white/10 bg-slate-900/50" : "border-slate-200 bg-slate-50"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setContent("");
            setCurrentPath("Belgeler/yeni-not.txt");
            updateWindowTitle(windowId, "Not Defteri — yeni-not.txt");
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
            isDark
              ? "border-white/15 hover:bg-white/10"
              : "border-slate-300 hover:bg-slate-200"
          }`}
        >
          <FilePlus className="w-3.5 h-3.5 text-sky-400" />
          <span>Yeni</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setPickerOpen(true);
            loadPickerFolder(pickerFolder);
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
            isDark
              ? "border-white/15 hover:bg-white/10"
              : "border-slate-300 hover:bg-slate-200"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
          <span>Buluttan Aç</span>
        </button>

        <input
          type="text"
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          placeholder="Örn: Belgeler/notlar.txt"
          className={`flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border font-mono text-xs focus:outline-none ${
            isDark
              ? "bg-slate-950 border-white/15 text-white focus:border-sky-400"
              : "bg-white border-slate-300 text-slate-900 focus:border-sky-500"
          }`}
        />

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? "Kaydediliyor..." : "Buluta Kaydet"}</span>
        </button>

        <button
          type="button"
          onClick={handleDownloadLocal}
          title="Cihaza İndir"
          className={`p-1.5 rounded-lg border cursor-pointer ${
            isDark
              ? "border-white/15 hover:bg-white/10"
              : "border-slate-300 hover:bg-slate-200"
          }`}
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Textarea */}
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Metninizi buraya yazın... Kaydet düğmesiyle doğrudan uzak dosya sistemine kaydedilir."
        className={`flex-1 w-full p-4 resize-none font-mono text-xs leading-relaxed focus:outline-none ${
          isDark
            ? "bg-slate-950/60 text-slate-100 placeholder-slate-500"
            : "bg-white text-slate-900 placeholder-slate-400"
        }`}
      />

      {/* Footer Info */}
      <div
        className={`px-3 py-1.5 border-t flex items-center justify-between text-[11px] opacity-70 ${
          isDark ? "border-white/10 bg-slate-900/40" : "border-slate-200 bg-slate-50"
        }`}
      >
        <span>Dosya yolu: {currentPath}</span>
        <span>
          {content.length} karakter • {content.split("\n").length} satır
        </span>
      </div>

      {/* Cloud File Picker Modal */}
      {pickerOpen && (
        <div
          onClick={() => setPickerOpen(false)}
          className="absolute inset-0 z-30 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border p-4 shadow-2xl ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold text-xs">Buluttan Metin Dosyası Aç</div>
              <div className="flex gap-1">
                {["Masaüstü", "Belgeler", "Resimler"].map((fld) => (
                  <button
                    key={fld}
                    type="button"
                    onClick={() => {
                      setPickerFolder(fld);
                      loadPickerFolder(fld);
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                      pickerFolder === fld
                        ? "bg-sky-500 text-white"
                        : isDark
                        ? "bg-white/10"
                        : "bg-slate-200"
                    }`}
                  >
                    {fld}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-1 mb-3">
              {pickerFiles.length === 0 ? (
                <div className="py-6 text-center opacity-60">Bu klasörde dosya yok.</div>
              ) : (
                pickerFiles.map((entry) => (
                  <button
                    key={entry.path}
                    type="button"
                    onClick={async () => {
                      if (entry.type === "folder") {
                        setPickerFolder(entry.path);
                        loadPickerFolder(entry.path);
                        return;
                      }
                      const res = await readFileTextFromCloud(entry.path);
                      if (res.ok && typeof res.text === "string") {
                        setContent(res.text);
                        setCurrentPath(entry.path);
                        updateWindowTitle(windowId, `Not Defteri — ${entry.path}`);
                        setPickerOpen(false);
                      } else {
                        addToast(res.error || "Dosya okunamadı.", "error");
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left cursor-pointer ${
                      isDark ? "hover:bg-white/10" : "hover:bg-slate-100"
                    }`}
                  >
                    <span className="font-medium truncate">
                      {entry.type === "folder" ? `📁 ${entry.name}` : `📄 ${entry.name}`}
                    </span>
                    <span className="text-[10px] opacity-60">{entry.type}</span>
                  </button>
                ))
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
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

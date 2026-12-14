"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  ArrowLeft,
  Home,
  FolderPlus,
  Upload,
  Download,
  Pencil,
  Trash2,
  RefreshCw,
  HardDrive,
  ChevronRight,
  FolderOpen,
  ExternalLink,
} from "lucide-react";
import {
  AppComponentProps,
  FsEntryClient,
  formatBytes,
} from "@/lib/os-types";
import { useOS } from "@/context/OSContext";
import { FileEntryIcon } from "@/components/os/AppIcon";

export function FileExplorerApp({ payload }: AppComponentProps) {
  const {
    desktopCode,
    theme,
    totalUsage,
    maxQuota,
    fsVersion,
    uploadFileToCloud,
    openFileEntry,
    notifyFsChanged,
    addToast,
  } = useOS();

  const [currentFolder, setCurrentFolder] = useState<string>(
    payload?.initialPath ?? ""
  );
  const [entries, setEntries] = useState<FsEntryClient[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  // Modal states for mkdir & rename
  const [mkdirOpen, setMkdirOpen] = useState<boolean>(false);
  const [mkdirName, setMkdirName] = useState<string>("");
  const [renameTarget, setRenameTarget] = useState<FsEntryClient | null>(null);
  const [renameValue, setRenameValue] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === "dark";

  const loadEntries = useCallback(
    async (folderToLoad: string) => {
      if (!desktopCode) return;
      setLoading(true);
      try {
        const res = await fetch(
          `/api/fs?code=${encodeURIComponent(desktopCode)}&folder=${encodeURIComponent(folderToLoad)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok && data.ok) {
          setEntries(data.entries || []);
        } else {
          addToast(data.error || "Klasör içeriği alınamadı.", "error");
        }
      } catch {
        addToast("Sunucu bağlantı hatası: klasör listelenemedi.", "error");
      } finally {
        setLoading(false);
      }
    },
    [desktopCode, addToast]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      void loadEntries(currentFolder);
    }, 0);
    return () => clearTimeout(t);
  }, [currentFolder, fsVersion, loadEntries]);

  const navigateTo = (folder: string) => {
    setSelectedPath(null);
    setCurrentFolder(folder);
  };

  const goUp = () => {
    if (!currentFolder) return;
    const parts = currentFolder.split("/").filter(Boolean);
    parts.pop();
    navigateTo(parts.join("/"));
  };

  const selectedEntry = entries.find((e) => e.path === selectedPath) || null;

  const handleFilesUpload = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    for (const f of files) {
      const res = await uploadFileToCloud(currentFolder, f);
      if (res.ok) {
        addToast(`"${f.name}" başarıyla yüklendi.`, "success");
      }
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = mkdirName.trim();
    if (!name || !desktopCode) return;

    if (name.includes("/") || name.includes("\\")) {
      addToast("Klasör adında eğik çizgi bulunamaz.", "error");
      return;
    }

    const targetPath = currentFolder ? `${currentFolder}/${name}` : name;
    try {
      const res = await fetch("/api/fs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mkdir",
          code: desktopCode,
          path: targetPath,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        addToast(data.error || "Klasör oluşturulamadı.", "error");
        return;
      }
      addToast(`"${name}" klasörü oluşturuldu.`, "success");
      setMkdirName("");
      setMkdirOpen(false);
      await notifyFsChanged();
    } catch {
      addToast("Sunucu bağlantı hatası.", "error");
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !desktopCode) return;
    const nextName = renameValue.trim();
    if (!nextName) return;

    try {
      const res = await fetch("/api/fs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rename",
          code: desktopCode,
          oldPath: renameTarget.path,
          newName: nextName,
          type: renameTarget.type,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        addToast(data.error || "Yeniden adlandırma başarısız.", "error");
        return;
      }
      addToast(`"${renameTarget.name}" -> "${nextName}" olarak değiştirildi.`, "success");
      setRenameTarget(null);
      setSelectedPath(null);
      await notifyFsChanged();
    } catch {
      addToast("Sunucu bağlantı hatası.", "error");
    }
  };

  const handleDeleteEntry = async (entry: FsEntryClient) => {
    if (!desktopCode) return;
    try {
      const res = await fetch("/api/fs", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: desktopCode,
          path: entry.path,
          type: entry.type,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        addToast(data.error || "Silme işlemi başarısız.", "error");
        return;
      }
      addToast(`"${entry.name}" silindi.`, "info");
      if (selectedPath === entry.path) setSelectedPath(null);
      await notifyFsChanged();
    } catch {
      addToast("Sunucu bağlantı hatası.", "error");
    }
  };

  const handleDownloadEntry = (entry: FsEntryClient) => {
    if (!desktopCode || entry.type !== "file") return;
    const url = `/api/fs/download?code=${encodeURIComponent(desktopCode)}&path=${encodeURIComponent(entry.path)}&download=1`;
    const a = document.createElement("a");
    a.href = url;
    a.download = entry.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const pathSegments = currentFolder ? currentFolder.split("/").filter(Boolean) : [];
  const quotaPct = Math.min(100, Math.round((totalUsage / maxQuota) * 100));

  const sidebarShortcuts = [
    { label: "Kök Dizin", path: "" },
    { label: "Masaüstü", path: "Masaüstü" },
    { label: "Belgeler", path: "Belgeler" },
    { label: "Resimler", path: "Resimler" },
  ];

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) {
          handleFilesUpload(e.dataTransfer.files);
        }
      }}
      className="h-full flex flex-col text-xs select-none relative"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleFilesUpload(e.target.files);
        }}
      />

      {/* Drag & Drop Overlay */}
      {isDragOver && (
        <div className="absolute inset-2 z-30 rounded-2xl border-2 border-dashed border-sky-400 bg-sky-500/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="px-5 py-3 rounded-xl bg-slate-900 text-white font-semibold shadow-xl">
            Dosyaları &quot;{currentFolder || "/"}&quot; klasörüne yüklemek için bırakın (Maks. 3 MB)
          </div>
        </div>
      )}

      {/* Top Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b ${
          isDark ? "border-white/10 bg-slate-900/50" : "border-slate-200 bg-slate-50"
        }`}
      >
        {/* Navigation + Breadcrumb Path Bar */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={goUp}
            disabled={!currentFolder}
            title="Üst Klasöre Dön"
            className={`p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-35 ${
              isDark
                ? "border-white/10 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>

          <div
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border overflow-x-auto min-w-0 flex-1 ${
              isDark
                ? "bg-slate-950/70 border-white/10"
                : "bg-white border-slate-300"
            }`}
          >
            <button
              type="button"
              onClick={() => navigateTo("")}
              className="flex items-center gap-1 font-semibold hover:text-sky-400 transition shrink-0 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{desktopCode}</span>
            </button>
            {pathSegments.map((seg, idx) => {
              const partial = pathSegments.slice(0, idx + 1).join("/");
              return (
                <React.Fragment key={partial}>
                  <ChevronRight className="w-3 h-3 opacity-45 shrink-0" />
                  <button
                    type="button"
                    onClick={() => navigateTo(partial)}
                    className="font-medium hover:text-sky-400 transition truncate shrink-0 cursor-pointer"
                  >
                    {seg}
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMkdirName("");
              setMkdirOpen(true);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
              isDark
                ? "border-white/15 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5 text-amber-400" />
            <span>Yeni Klasör</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold transition cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Dosya Yükle</span>
          </button>

          {selectedEntry && (
            <>
              {selectedEntry.type === "file" && (
                <button
                  type="button"
                  onClick={() => handleDownloadEntry(selectedEntry)}
                  title="Özgün Adıyla İndir"
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                    isDark
                      ? "border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/15"
                      : "border-emerald-600/40 text-emerald-700 hover:bg-emerald-50"
                  }`}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>İndir</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setRenameTarget(selectedEntry);
                  setRenameValue(selectedEntry.name);
                }}
                title="Yeniden Adlandır"
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  isDark
                    ? "border-white/15 hover:bg-white/10"
                    : "border-slate-300 hover:bg-slate-200"
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleDeleteEntry(selectedEntry)}
                title="Sil"
                className="p-1.5 rounded-lg border border-rose-500/35 text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => loadEntries(currentFolder)}
            title="Yenile"
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              isDark
                ? "border-white/10 hover:bg-white/10"
                : "border-slate-300 hover:bg-slate-200"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Body: Sidebar + Main Content */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Sidebar */}
        <div
          className={`w-44 shrink-0 border-r p-2.5 flex flex-col justify-between ${
            isDark ? "border-white/10 bg-slate-950/35" : "border-slate-200 bg-slate-100/70"
          }`}
        >
          <div className="space-y-1">
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider opacity-55">
              Hızlı Erişim
            </div>
            {sidebarShortcuts.map((item) => {
              const active = currentFolder === item.path;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigateTo(item.path)}
                  className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-left font-medium transition cursor-pointer ${
                    active
                      ? "bg-sky-500/20 text-sky-400 font-semibold"
                      : isDark
                      ? "hover:bg-white/5"
                      : "hover:bg-slate-200/70"
                  }`}
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quota Gauge */}
          <div
            className={`p-2.5 rounded-xl border ${
              isDark ? "bg-slate-900/70 border-white/10" : "bg-white border-slate-200"
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold mb-1.5">
              <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bulut Kotası</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-700/40 overflow-hidden mb-1.5">
              <div
                className={`h-full rounded-full transition-all ${
                  quotaPct > 85 ? "bg-rose-500" : "bg-emerald-400"
                }`}
                style={{ width: `${quotaPct}%` }}
              />
            </div>
            <div className="text-[10px] opacity-75">
              {formatBytes(totalUsage)} / 20 MB
            </div>
            <div className="text-[10px] opacity-55">Maks. dosya: 3 MB</div>
          </div>
        </div>

        {/* File & Folder Table */}
        <div
          onClick={() => setSelectedPath(null)}
          className="flex-1 min-w-0 overflow-y-auto p-3"
        >
          {entries.length === 0 && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-60 py-12">
              <FolderOpen className="w-10 h-10 mb-2 text-amber-400 opacity-75" />
              <div className="font-semibold mb-1">Bu klasör boş</div>
              <div className="text-[11px]">
                Dosya yüklemek için sürükleyip bırakın veya &quot;Dosya Yükle&quot; düğmesini kullanın.
              </div>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr
                  className={`border-b text-[11px] opacity-65 ${
                    isDark ? "border-white/10" : "border-slate-200"
                  }`}
                >
                  <th className="pb-2 pl-2 font-semibold">Ad</th>
                  <th className="pb-2 font-semibold w-24">Tür</th>
                  <th className="pb-2 font-semibold w-24">Boyut</th>
                  <th className="pb-2 pr-2 font-semibold text-right w-32">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isSelected = selectedPath === entry.path;
                  return (
                    <tr
                      key={entry.path}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPath(entry.path);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (entry.type === "folder") {
                          navigateTo(entry.path);
                        } else {
                          openFileEntry(entry);
                        }
                      }}
                      className={`border-b transition cursor-pointer ${
                        isDark ? "border-white/5" : "border-slate-100"
                      } ${
                        isSelected
                          ? isDark
                            ? "bg-sky-500/20"
                            : "bg-sky-100"
                          : isDark
                          ? "hover:bg-white/5"
                          : "hover:bg-slate-100"
                      }`}
                    >
                      <td className="py-2 pl-2 pr-3">
                        <div className="flex items-center gap-2.5">
                          <FileEntryIcon
                            name={entry.name}
                            type={entry.type}
                            className="w-4 h-4 shrink-0"
                          />
                          <span className="font-medium truncate max-w-[260px]">
                            {entry.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 opacity-70">
                        {entry.type === "folder" ? "Klasör" : "Dosya"}
                      </td>
                      <td className="py-2 opacity-70 tabular-nums">
                        {entry.type === "folder" ? "—" : formatBytes(entry.size)}
                      </td>
                      <td
                        className="py-2 pr-2 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              if (entry.type === "folder") {
                                navigateTo(entry.path);
                              } else {
                                openFileEntry(entry);
                              }
                            }}
                            title="Aç"
                            className={`p-1 rounded hover:bg-sky-500/20 text-sky-400 cursor-pointer`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          {entry.type === "file" && (
                            <button
                              type="button"
                              onClick={() => handleDownloadEntry(entry)}
                              title="İndir"
                              className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(entry);
                              setRenameValue(entry.name);
                            }}
                            title="Yeniden Adlandır"
                            className="p-1 rounded hover:bg-amber-500/20 text-amber-400 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(entry)}
                            title="Sil"
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* New Folder Dialog */}
      {mkdirOpen && (
        <div
          onClick={() => setMkdirOpen(false)}
          className="absolute inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleCreateFolder}
            className={`w-full max-w-xs rounded-2xl border p-4 shadow-xl ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <div className="font-bold text-xs mb-2.5">Yeni Klasör Oluştur</div>
            <input
              type="text"
              value={mkdirName}
              onChange={(e) => setMkdirName(e.target.value)}
              placeholder="Klasör adı..."
              autoFocus
              className={`w-full px-3 py-2 rounded-xl border text-xs mb-3 focus:outline-none ${
                isDark
                  ? "bg-slate-950 border-white/15 text-white focus:border-sky-400"
                  : "bg-slate-100 border-slate-300 text-slate-900 focus:border-sky-500"
              }`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMkdirOpen(false)}
                className="px-3 py-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-sky-500 text-white font-semibold cursor-pointer"
              >
                Oluştur
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename Dialog */}
      {renameTarget && (
        <div
          onClick={() => setRenameTarget(null)}
          className="absolute inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleRenameSubmit}
            className={`w-full max-w-xs rounded-2xl border p-4 shadow-xl ${
              isDark
                ? "bg-slate-900 border-white/15 text-white"
                : "bg-white border-slate-300 text-slate-900"
            }`}
          >
            <div className="font-bold text-xs mb-2.5">Yeniden Adlandır</div>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              autoFocus
              className={`w-full px-3 py-2 rounded-xl border text-xs mb-3 focus:outline-none ${
                isDark
                  ? "bg-slate-950 border-white/15 text-white focus:border-sky-400"
                  : "bg-slate-100 border-slate-300 text-slate-900 focus:border-sky-500"
              }`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="px-3 py-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
              >
                İptal
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-sky-500 text-white font-semibold cursor-pointer"
              >
                Kaydet
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

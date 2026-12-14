"use client";

import React from "react";
import {
  FolderOpen,
  Activity,
  FileText,
  Sliders,
  Files,
  Calculator,
  QrCode,
  KeyRound,
  Braces,
  Terminal,
  Image as ImageIcon,
  FileSpreadsheet,
  FileArchive,
  File,
  AppWindow,
} from "lucide-react";

export function AppIcon({
  iconName,
  className = "w-5 h-5",
}: {
  iconName: string;
  className?: string;
}) {
  switch (iconName) {
    case "explorer":
      return <FolderOpen className={className} />;
    case "taskmgr":
      return <Activity className={className} />;
    case "notepad":
      return <FileText className={className} />;
    case "photo-editor":
      return <Sliders className={className} />;
    case "pdf-tool":
      return <Files className={className} />;
    case "calculator":
      return <Calculator className={className} />;
    case "qr-generator":
      return <QrCode className={className} />;
    case "password-gen":
      return <KeyRound className={className} />;
    case "json-formatter":
      return <Braces className={className} />;
    case "terminal":
      return <Terminal className={className} />;
    default:
      return <AppWindow className={className} />;
  }
}

export function FileEntryIcon({
  name,
  type,
  className = "w-5 h-5",
}: {
  name: string;
  type: "file" | "folder";
  className?: string;
}) {
  if (type === "folder") {
    return <FolderOpen className={`${className} text-amber-400`} />;
  }
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "webp", "gif", "svg"].includes(ext)) {
    return <ImageIcon className={`${className} text-emerald-400`} />;
  }
  if (ext === "pdf") {
    return <Files className={`${className} text-rose-400`} />;
  }
  if (["json", "js", "ts", "html", "css"].includes(ext)) {
    return <Braces className={`${className} text-sky-400`} />;
  }
  if (["txt", "md", "log"].includes(ext)) {
    return <FileText className={`${className} text-indigo-300`} />;
  }
  if (["csv", "xlsx"].includes(ext)) {
    return <FileSpreadsheet className={`${className} text-teal-400`} />;
  }
  if (["zip", "rar", "tar", "gz"].includes(ext)) {
    return <FileArchive className={`${className} text-orange-400`} />;
  }
  return <File className={`${className} text-slate-300`} />;
}

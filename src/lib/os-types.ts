import type { ComponentType } from "react";

export interface FsEntryClient {
  name: string;
  path: string;
  type: "file" | "folder";
  size: number;
  uploadedAt: string;
}

export interface WindowPayload {
  initialPath?: string;
  filePath?: string;
  fileName?: string;
}

export interface WindowInstance {
  id: string;
  app: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  openedAt: number;
  payload?: WindowPayload;
}

export interface AppComponentProps {
  windowId: string;
  payload?: WindowPayload;
}

export interface AppDefinition {
  id: string;
  title: string;
  category: string;
  description: string;
  iconName: string;
  accentColor: string;
  isCore?: boolean; // true for explorer & taskmgr (excluded from the 6+ user app count)
  isHeavy?: boolean;
  defaultWidth?: number;
  defaultHeight?: number;
  showOnDesktop?: boolean;
  component: ComponentType<AppComponentProps>;
}

export interface WallpaperOption {
  id: string;
  name: string;
  cssBackground: string;
  previewGradient: string;
}

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: "aurora",
    name: "Kuzey Işıkları",
    cssBackground:
      "radial-gradient(circle at 18% 20%, rgba(16, 185, 129, 0.42) 0%, transparent 45%), radial-gradient(circle at 82% 22%, rgba(56, 189, 248, 0.38) 0%, transparent 48%), radial-gradient(circle at 52% 82%, rgba(99, 102, 241, 0.42) 0%, transparent 55%), linear-gradient(135deg, #060b19 0%, #0d1b2a 50%, #13152c 100%)",
    previewGradient: "linear-gradient(135deg, #10b981, #38bdf8, #6366f1)",
  },
  {
    id: "anatolia",
    name: "Kapadokya Gün Batımı",
    cssBackground:
      "radial-gradient(circle at 24% 25%, rgba(251, 146, 60, 0.45) 0%, transparent 48%), radial-gradient(circle at 78% 30%, rgba(244, 63, 94, 0.38) 0%, transparent 50%), radial-gradient(circle at 50% 85%, rgba(168, 85, 247, 0.35) 0%, transparent 55%), linear-gradient(135deg, #1a0b1c 0%, #2d142c 50%, #131126 100%)",
    previewGradient: "linear-gradient(135deg, #fb923c, #f43f5e, #a855f7)",
  },
  {
    id: "bosphorus",
    name: "Derin Boğaz Mavisi",
    cssBackground:
      "radial-gradient(circle at 20% 75%, rgba(14, 165, 233, 0.44) 0%, transparent 52%), radial-gradient(circle at 80% 18%, rgba(45, 212, 191, 0.34) 0%, transparent 45%), linear-gradient(145deg, #041424 0%, #082f49 52%, #0f172a 100%)",
    previewGradient: "linear-gradient(135deg, #082f49, #0ea5e9, #2dd4bf)",
  },
  {
    id: "daylight",
    name: "Aydınlık Bulutlar",
    cssBackground:
      "radial-gradient(circle at 20% 20%, rgba(56, 189, 248, 0.45) 0%, transparent 48%), radial-gradient(circle at 80% 30%, rgba(129, 140, 248, 0.42) 0%, transparent 50%), radial-gradient(circle at 50% 85%, rgba(52, 211, 153, 0.35) 0%, transparent 52%), linear-gradient(135deg, #cbd5e1 0%, #dbeafe 50%, #e0e7ff 100%)",
    previewGradient: "linear-gradient(135deg, #38bdf8, #818cf8, #e0e7ff)",
  },
];

export const CLIENT_MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
export const CLIENT_MAX_QUOTA = 20 * 1024 * 1024; // 20 MB

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

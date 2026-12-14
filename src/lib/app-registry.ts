import { AppDefinition } from "@/lib/os-types";
import { FileExplorerApp } from "@/components/apps/FileExplorerApp";
import { TaskManagerApp } from "@/components/apps/TaskManagerApp";
import { NotepadApp } from "@/components/apps/NotepadApp";
import { PhotoEditorApp } from "@/components/apps/PhotoEditorApp";
import { PdfToolApp } from "@/components/apps/PdfToolApp";
import { CalculatorApp } from "@/components/apps/CalculatorApp";
import { QrGeneratorApp } from "@/components/apps/QrGeneratorApp";
import { PasswordGeneratorApp } from "@/components/apps/PasswordGeneratorApp";
import { JsonFormatterApp } from "@/components/apps/JsonFormatterApp";
import { TerminalApp } from "@/components/apps/TerminalApp";

/**
 * Tekil Uygulama Kayıt Listesi (Ortak Kural 8 & Ortak Ölçüt: Uygulama Kaydı)
 * Masaüstü simgeleri, Başlat menüsü ve Görev çubuğu doğrudan bu listeden beslenir.
 * Yeni bir uygulama eklemek için bu listeye bir satır eklemek yeterlidir.
 */
export const APPS_REGISTRY: AppDefinition[] = [
  // Çekirdek (Core) Sistem Bileşenleri (Modül 4 ve Modül 5 — uygulama sayısına girmez)
  {
    id: "explorer",
    title: "Dosya Gezgini",
    category: "Çekirdek Sistem",
    description: "Uzak bulut dosya sistemini yönetir",
    iconName: "explorer",
    accentColor: "bg-gradient-to-br from-amber-400 to-orange-500",
    isCore: true,
    defaultWidth: 840,
    defaultHeight: 530,
    component: FileExplorerApp,
  },
  {
    id: "taskmgr",
    title: "Görev Yöneticisi",
    category: "Çekirdek Sistem",
    description: "Açık pencereleri, çalışma süresini ve sistem yükünü izler",
    iconName: "taskmgr",
    accentColor: "bg-gradient-to-br from-teal-500 to-emerald-600",
    isCore: true,
    defaultWidth: 670,
    defaultHeight: 470,
    component: TaskManagerApp,
  },

  // Seçilen Kullanıcı Uygulamaları (Modül 6: En az 6 uygulama + Ağır iş uygulamaları)
  {
    id: "photo-editor",
    title: "Fotoğraf Editörü",
    category: "Görsel",
    description: "Fotoğraf açar, kırpar, döndürür, parlaklık ve filtre uygular",
    iconName: "photo-editor",
    accentColor: "bg-gradient-to-br from-pink-500 to-rose-600",
    isHeavy: true,
    defaultWidth: 910,
    defaultHeight: 580,
    component: PhotoEditorApp,
  },
  {
    id: "pdf-tool",
    title: "PDF Birleştir & Böl",
    category: "Dosya ve Belge",
    description: "PDF dosyalarını tarayıcıda birleştirir veya sayfa aralığını ayırır",
    iconName: "pdf-tool",
    accentColor: "bg-gradient-to-br from-rose-500 to-red-600",
    isHeavy: true,
    defaultWidth: 780,
    defaultHeight: 540,
    component: PdfToolApp,
  },
  {
    id: "notepad",
    title: "Not Defteri",
    category: "Dosya ve Belge",
    description: "Metin düzenler, uzak dosya sistemine kaydeder ve açar",
    iconName: "notepad",
    accentColor: "bg-gradient-to-br from-sky-500 to-blue-600",
    defaultWidth: 660,
    defaultHeight: 470,
    component: NotepadApp,
  },
  {
    id: "terminal",
    title: "Bulut Terminal",
    category: "Sistem",
    description: "help, ls, cat, mkdir, clear komutlarıyla bulut dosyalarını yönetir",
    iconName: "terminal",
    accentColor: "bg-gradient-to-br from-slate-700 to-slate-900",
    defaultWidth: 690,
    defaultHeight: 450,
    component: TerminalApp,
  },
  {
    id: "calculator",
    title: "Hesap Makinesi",
    category: "Yardımcı",
    description: "Dört işlem ve temel matematiksel fonksiyonlar",
    iconName: "calculator",
    accentColor: "bg-gradient-to-br from-indigo-500 to-violet-600",
    defaultWidth: 360,
    defaultHeight: 490,
    component: CalculatorApp,
  },
  {
    id: "qr-generator",
    title: "QR Kod Üretici",
    category: "Yardımcı",
    description: "Metin veya bağlantıdan QR kod çizer, indirir ve buluta kaydeder",
    iconName: "qr-generator",
    accentColor: "bg-gradient-to-br from-cyan-500 to-teal-600",
    defaultWidth: 520,
    defaultHeight: 490,
    component: QrGeneratorApp,
  },
  {
    id: "password-gen",
    title: "Parola Üretici",
    category: "Yardımcı",
    description: "Kriptografik güvenli rastgele parola üretir",
    iconName: "password-gen",
    accentColor: "bg-gradient-to-br from-emerald-500 to-green-600",
    defaultWidth: 510,
    defaultHeight: 460,
    component: PasswordGeneratorApp,
  },
  {
    id: "json-formatter",
    title: "JSON Biçimlendirici",
    category: "Yardımcı",
    description: "JSON verisini doğrular, girintiler ve buluta kaydeder",
    iconName: "json-formatter",
    accentColor: "bg-gradient-to-br from-purple-500 to-fuchsia-600",
    defaultWidth: 740,
    defaultHeight: 500,
    component: JsonFormatterApp,
  },
];

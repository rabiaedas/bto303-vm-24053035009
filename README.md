# BulutOS — Bulut Tabanlı Web İşletim Sistemi (BTÖ-303)

Tarayıcıda tam ekran çalışan, bulut dosya sistemine sahip (**Vercel Blob**) özgün Web İşletim Sistemi.

## Mimari ve Modüller

- **Modül 1 — Masaüstü ve Pencere Yöneticisi:** Tam ekran katman, uygulama ve bulut `Masaüstü` klasörü simgeleri, `pointerdown/move/up` ile ekran dışına taşmayan sürükleme, 8 yönlü boyutlandırma, küçült/büyüt/kapat ve tıklamayla `z-index` öne getirme ([WindowFrame.tsx](src/components/os/WindowFrame.tsx), [Desktop.tsx](src/components/os/Desktop.tsx)).
- **Modül 2 — Görev Çubuğu ve Başlat Menüsü:** Açık pencere düğmeleri, dışına tıklayınca kapanan Başlat menüsü, canlı saat/tarih, sağ tık bağlam menüsü ve uzak `.ayarlar.json` dosyasına kaydedilen 4 duvar kağıdı seçeneği ([Taskbar.tsx](src/components/os/Taskbar.tsx)).
- **Modül 3 — Tam Ekran ve Görünüm:** Açılış (boot) ekranı, masaüstü kodu giriş ekranı, `fullscreenchange` (`Esc` dahil) senkronlu Tam Ekran düğmesi ve buluta kaydedilen Açık/Koyu tema ([BootAndLogin.tsx](src/components/os/BootAndLogin.tsx)).
- **Modül 4 — Görev Yöneticisi:** Çekirdek süreç izleyici; anlık açık pencere listesi, görev sonlandırma, çalışma süresi, çevrimiçi/çevrimdışı durumu ve bellek/tahmini yük göstergesi ([TaskManagerApp.tsx](src/components/apps/TaskManagerApp.tsx)).
- **Modül 5 — Uzak Masaüstü ve Bulut Dosya Sistemi:** 3–20 karakterlik masaüstü kodu ile üyelik gerektirmeyen uzak masaüstü; ilk girişte `Masaüstü`, `Belgeler`, `Resimler` ve `Belgeler/Merhaba.txt` otomatik kurulumu; klasör oluşturma (`.klasor`), yeniden adlandırma, silme, sürükle-bırak yükleme, özgün adla indirme; yükleme başlamadan **3 MB dosya** ve **20 MB toplam kota** kontrolü ([storage.ts](src/lib/storage.ts), [FileExplorerApp.tsx](src/components/apps/FileExplorerApp.tsx)).
- **Modül 6 — Uygulama Seti (Tek Kayıt Listesi):** Tüm uygulamalar [app-registry.ts](src/lib/app-registry.ts) içinde tek listede tanımlıdır:
  1. **Fotoğraf Editörü (Ağır İş):** Canvas API + `FileReader` + `toBlob` ile tarayıcıda kırpma, 90° döndürme, parlaklık/kontrast/doygunluk/sepya/siyah-beyaz filtreleri; indirme ve uzak `Resimler` klasörüne kaydetme.
  2. **PDF Birleştir & Böl (Ağır İş):** `pdf-lib` ile tamamen istemci tarafında çoklu PDF birleştirme ve sayfa aralığı ayırma; indirme ve uzak `Belgeler` klasörüne kaydetme.
  3. **Not Defteri:** Uzak dosya sisteminden metin açma ve kaydetme.
  4. **Bulut Terminal:** Uzak dosya sistemine bağlı `help`, `ls`, `cd`, `pwd`, `cat`, `mkdir`, `clear` komutları.
  5. **Hesap Makinesi:** Dört işlem ve karekök/kare/işaret fonksiyonları.
  6. **QR Kod Üretici:** `qrcode` kütüphanesiyle renkli QR üretme, PNG indirme ve `Resimler`'e kaydetme.
  7. **Parola Üretici:** `crypto.getRandomValues` ile güvenli rastgele parola üretimi.
  8. **JSON Biçimlendirici:** `JSON.parse` / `JSON.stringify` doğrulama, girintileme ve buluta kaydetme.

## Geliştirme ve Vercel Yayını

1. Yerelde çalıştırmak için (`BLOB_READ_WRITE_TOKEN` tanımlı değilse otomatik `.local-blob-storage` klasörünü kullanır):
   ```bash
   npm install
   npm run dev
   ```
2. Vercel'de yayınlamak için projeyi Vercel'e bağlayın ve **Storage -> Vercel Blob** mağazası ekleyerek `BLOB_READ_WRITE_TOKEN` ortam değişkeninin projeye otomatik tanımlanmasını sağlayın. Depolama anahtarı yalnızca sunucu uçlarında (`/api/fs/*`) okunur, istemciye asla gönderilmez.
"# bto303-vm-24053035009" 

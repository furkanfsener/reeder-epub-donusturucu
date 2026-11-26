<p align="center"><img src="app/build/icon.png" width="128" alt=""></p>

<h1 align="center">Reeder EPUB Dönüştürücü</h1>

<p align="center">PDF, metin ve mangaları e-okuyucun için temiz EPUB'a çeviren Windows uygulaması.<br>
Her şey bilgisayarında işlenir, hiçbir dosya internete yüklenmez.</p>

<p align="center"><a href="../../releases/latest"><b>⬇ Son sürümü indir</b></a></p>

![Uygulama ekranı](docs/ekran.png)

## Neler yapar

**Kitap modu** · PDF, TXT, MD, HTML, EPUB
- Satır sonlarını ve tirelemeyi onarır; sayfa numaralarını ve üst bilgileri atar
- Bölümleri bulur, içindekiler oluşturur; istersen oluşturmadan önce düzenlersin
- Çok sütunlu dergi sayfalarını doğru sırayla okur
- Taranmış PDF'leri **OCR** ile metne çevirir (Türkçe + İngilizce, çevrimdışı)
- Kobo için `.kepub`, seri bilgisi, özel kapak

**Manga modu** · CBZ, CBR, PDF, EPUB, görseller
- Beyaz kenar kırpma, otomatik kontrast, keskinleştirme, 16 gri ton
- Çift sayfaları böler ya da yan çevirir; uzun webtoon şeritlerini keser
- **Panel panel okuma:** her panel ekrana büyütülür
- Renkli ekranlarda (Kaleido) renkleri korur

**Cihazlar:** Kindle, Kobo, Boox, PocketBook, Tolino ve Reeder modelleri hazır ayarlı. USB ile bağlı cihaz bulunur, kitaplar tek tıkla gönderilir.

## Kurulum

[Releases](../../releases/latest) sayfasından `Reeder-EPUB-Donusturucu-Kurulum.exe` dosyasını indirip çalıştır.
Kurulum imzasız olduğu için Windows uyarı verirse: **Daha fazla bilgi → Yine de çalıştır**.

## Geliştirme

```powershell
cd app
npm install
npm start          # kaynaktan çalıştır
npm run dist       # kurulum dosyası üret (../dist)
```

Testler ve ayrıntılar için [GELISTIRME.txt](GELISTIRME.txt).

Electron · pdf.js · JSZip · tesseract.js · node-unrar-js

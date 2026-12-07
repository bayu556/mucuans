# Mucuans

Aplikasi pencatat keuangan pribadi (web app mobile, bisa di-install sebagai PWA). Tanpa backend dan tanpa build step; data tersimpan di browser (localStorage).

## Fitur
- Dompet/aset dengan warna kartu, saldo awal, dan total aset yang bisa diatur
- Catat pemasukan, pengeluaran, dan transfer antar dompet
- Transaksi: pencarian, filter tipe, waktu, kategori, dompet, urutan, ekspor CSV
- Report: arus kas, kekayaan & portofolio, ringkasan, statistik, pengeluaran per kategori
- Cuan Performance: target bulanan dan perbandingan 6 bulan
- Budgeting Challenge: limit per kategori, mingguan/bulanan/kustom, ulang otomatis
- Dream Journey (nabung), Hutang & Piutang, Investasi, kelola kategori
- Scan Struk (foto struk dilampirkan, isi total manual; belum ada OCR)
- Tema Terang/Bold/Pastel, bahasa ID/EN (sebagian), kunci PIN, backup/restore JSON

## Pasang sebagai aplikasi Android (APK)
Setiap push ke `main` otomatis membuat APK lewat GitHub Actions. Buka tab **Releases** di repo, unduh `Mucuans.apk`, lalu pasang di HP (izinkan "install dari sumber tidak dikenal").

## Cara pakai
Di HP: unduh file `Mucuans.html` saja (satu file, tidak perlu ekstrak ZIP) lalu buka dengan Chrome.

Buka `index.html` langsung di browser, atau jalankan server statis:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000. Untuk install di HP, buka lewat HTTPS (mis. GitHub Pages) lalu "Add to Home screen".

# 🌟 Rehbera: Yapay Zeka Destekli Bütüncül Rehabilitasyon Sistemi

**Canlı Uygulama:** [rehbera.zeuleg.dev](https://rehbera.zeuleg.dev)
**API Servisi:** [rehbera-api.zeuleg.dev](https://rehbera-api.zeuleg.dev)

**Takım:** Zetora
**Üyeler:** Cengizhan Göçer, Hüseyin Taha Adanur
**Etkinlik:** Developers Club Hackathon - Atatürk Üniversitesi (Mayıs 2026)

---

## 🎯 1. Misyon ve Problem Tanımı

**Hedef Kitle:** Motor beceri kaybı yaşayan engelli bireyler ve fizik tedavi sürecindeki hastalar.
**Problem:** Geleneksel rehabilitasyon süreçlerinin hastane dışında takibinin zor olması ve hastanın motivasyonunu kaybetmesi.
**Çözüm:** MediaPipe AI ile iskelet takibi yaparak egzersizleri oyunlaştıran ve bu verileri Gemini LLM ile analiz ederek kişiselleştirilmiş sağlık asistanlığı sunan dijital bir ekosistem.

---

## 🚀 2. Teknik Mimari ve Sistem Kararlılığı

Proje, yüksek erişilebilirlik ve ölçeklenebilirlik hedeflenerek modern bir DevOps mimarisiyle kurgulanmıştır.

- **Frontend:** React (Vite.js) & TailwindCSS (Vercel üzerinde host edilmektedir).
- **Backend:** Node.js (Express) & Prisma ORM v6 (DigitalOcean VPS üzerinde).
- **Veritabanı:** PostgreSQL.
- **DevOps:** \* **CI/CD:** GitHub Actions ile otomatik derleme ve sunucuya transfer.
  - **Güvenlik:** Nginx Reverse Proxy, Cloudflare Full Strict SSL.
  - **Performans:** PM2 ile Zero-Downtime çalışma ve Vercel CDN entegrasyonu.

---

## 🧠 3. Kullanılan AI Modelleri ve Teknolojiler

Yarışma kuralları gereği kullanılan hazır model ve kütüphaneler:

1.  **Google MediaPipe (Görüntü İşleme):** Hastanın eklem açılarını (ROM) ve hareket hızını gerçek zamanlı tespit etmek için kullanılmıştır.
2.  **Google Gemini AI (LLM):** `patientController.ts` üzerinden gelen hasta metriklerini analiz ederek profesyonel tavsiyeler üretir.
3.  **Cross-Origin Isolation:** Yüksek performanslı AI hesaplamaları için `SharedArrayBuffer` ve özel HTTP başlıkları (COOP/COEP) yapılandırılmıştır.

---

## ♿ 4. Kullanıcı Deneyimi ve Erişilebilirlik

- **Oyunlaştırma:** "Elma Toplama" modülü ile fiziksel egzersizler eğlenceli bir aktiviteye dönüştürülmüştür.
- **Bakıcı Dashboard:** Hasta verileri (su, ilaç, moral) tek ekranda toplanır ve Gemini AI tarafından yorumlanır.
- **Minimalist Tasarım:** Koyu tema ve yüksek kontrastlı renk paleti (Teal/Emerald) ile göz yormayan, odaklanmayı artıran bir arayüz sunulmuştur.

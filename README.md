# 🌟 Rehbera: Yapay Zeka Destekli Bütüncül Rehabilitasyon Sistemi

**Takım:** Zetora (Cengizhan Göçer, Hüseyin Taha)
**Hackathon:** Bilim Erzurum Hackathon (Mayıs 2026)

---

## 🎯 1. Problem ve Hedef Kitle (Amaç ve Misyon)

**Hedef Kitle:** Fiziksel engelli bireyler, kısıtlı motor becerilerine sahip hastalar ve inme/felç sonrası fizik tedavi gören bireyler.
**Problem:** Evde devam etmesi gereken fizik tedavi süreçlerinin ölçülememesi, hastanın motivasyon kaybı yaşaması ve bakıcı/doktorların anlık durum (su, ilaç, moral) takibini yapamamasıdır.
**Çözüm:** Hastaların fiziksel hareketlerini kamera ile algılayıp oyunlaştıran (Elma Toplama) ve bu verileri hastanın günlük sağlık metrikleriyle birleştirerek Büyük Dil Modelleri (LLM) ile analiz eden **ölçülebilir ve dijital** bir sağlık asistanı.

---

## 🚀 2. Teknik Altyapı ve Kararlılık (30 Puan)

Sistem endüstri standartlarında, mikroservis mantığına yakın bir monorepo mimarisiyle kurulmuştur. %100 bulut tabanlıdır ve CI/CD hattı ile kesintisiz çalışır.

- **Frontend:** React (Vite.js), TailwindCSS
- **Backend:** Node.js (Express), Prisma ORM v6
- **Veritabanı:** PostgreSQL (DigitalOcean VPS üzerinde)
- **DevOps & Dağıtım:** \* Sunucu: DigitalOcean Ubuntu VPS
  - Proxy & Güvenlik: Nginx Reverse Proxy, Cloudflare (Full Strict SSL)
  - CI/CD: GitHub Actions ile tam otomatik derleme ve SCP transferi.
  - Süreç Yönetimi: PM2 (Zero-downtime restart)

---

## 🧠 3. Kullanılan AI / ML Modelleri ve Kütüphaneler

Yarışma kuralı Madde 4 gereği projede kullanılan açık kaynak ve API tabanlı modeller:

1. **Görüntü İşleme Modeli:** `Google MediaPipe (Holistic / Pose Landmark)`
   - _Kullanım Amacı:_ Hastanın bilgisayar kamerası üzerinden vücut iskelet yapısını (2D/3D landmarks) gerçek zamanlı ve donanım hızlandırmalı (WebAssembly) olarak tespit etmek. Kolların Esneklik Açıları (ROM - Range of Motion) bu modelle ölçülür.
2. **Büyük Dil Modeli (LLM):** `Google Gemini API (@google/generative-ai v0.24)`
   - _Kullanım Amacı:_ Hastanın oyun skorları, su tüketimi, ilaç takibi ve moral durumunu birleştirerek bakıcıya veya doktora anlık, medikal odaklı tavsiyeler üretmek.

---

## ♿ 4. Erişilebilirlik, Kullanıcı Deneyimi ve Problem Çözümü (50 Puan)

- **Oyunlaştırma (Gamification):** Ağrılı ve sıkıcı geçebilen kol kaldırma egzersizleri, MediaPipe entegreli "Elma Toplama" oyunu ile eğlenceli hale getirilmiştir. Giyilebilir hiçbir cihaza (sensör, VR) ihtiyaç yoktur; sadece web kamerası yeterlidir.
- **Bakıcı Paneli:** Hastanın durumu ve oyun skorları anlık olarak backend veritabanına yansır. Bakıcı, tek bir ekrandan hastanın ilaç, su, moral durumunu girer.
- **Proaktif Önlem:** Girilen veriler, Gemini AI tarafından analiz edilerek _"Hasta ilacını almamış ve morali bozuk, oyun skoru da düştü. Lütfen x durumuna dikkat edin"_ şeklinde asiste edilir.

---

## ⚙️ 5. Kurulum (Kurumsal Dağıtım)

Projenin Backend altyapısı canlıdadır (`https://rehbera-api.zeuleg.dev`).

**Lokalde Çalıştırmak İçin:**

```bash
# Frontend
cd frontend
npm install
npm run dev

# Backend
cd backend
npm install
npx prisma generate
npm run dev
```

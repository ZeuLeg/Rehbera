import { GoogleGenerativeAI } from "@google/generative-ai";
// API Anahtarı Kontrolü (Hata ayıklama için kritik)
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("❌ HATA: .env dosyasında GEMINI_API_KEY bulunamadı!");
}

const genAI = new GoogleGenerativeAI(apiKey || "");
const model = genAI.getGenerativeModel({ model: "gemini-3.1-flash-lite" });

export const generateCaregiverAdvice = async (water: number, meds: boolean, mood: string) => {
  try {
    const prompt = `
      Sistem: Alzheimer Hasta Bakım Asistanı (Rehbera).
      Veriler:
      - Su tüketimi: ${water}ml
      - İlaç alındı mı: ${meds ? 'Evet' : 'Hayır'}
      - Bakıcı gözlemi: ${mood}

      Görev: Bu verilere dayanarak bakıcıya profesyonel, empatik ve kısa (maks 2 cümle) Türkçe tavsiye ver.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    return text;
  } catch (error: any) {
    // Detaylı hata analizi
    console.error("⚠️ Gemini API Hatası:", error.message);

    if (error.message.includes("404")) {
      return "Sistem hatası: Model bulunamadı. Lütfen model ismini (gemini-3.1-flash-lite) kontrol edin.";
    }

    return "Veri kaydedildi. Şu an AI tavsiyesi üretilemiyor, lütfen rutin takibe devam edin.";
  }
};
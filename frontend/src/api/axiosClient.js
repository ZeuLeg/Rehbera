import axios from "axios";

const api = axios.create({
  baseURL: "https://rehbera-api.zeuleg.dev",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000, // İstek 10 saniyeden uzun sürerse iptal et
});

// Response Interceptor: Backend'den dönen { "success": true, "data": [...] } yapısını yönetir
api.interceptors.response.use(
  (response) => {
    // Sadece data kısmını döndürerek bileşen içindeki kodunu temiz tutar
    return response.data;
  },
  (error) => {
    // CORS, Preflight veya 500 hatalarını burada merkezi olarak yakalayabilirsin
    if (error.response) {
      console.error("API Hatası:", error.response.data);
    } else if (error.request) {
      console.error(
        "Sunucuya ulaşılamıyor (Muhtemel CORS veya Network Hatası):",
        error.message,
      );
    }
    return Promise.reject(error);
  },
);

export default api;

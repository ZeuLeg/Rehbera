import { useState, useEffect, useRef } from "react";
import axios from "axios";
import CameraStream from "./components/CameraStream";

// MERKEZİ API İSTEMCİSİ (Cengizhan'ın Canlı Sunucusu)
const api = axios.create({
  baseURL: "https://rehbera-api.zeuleg.dev",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Axios Response Interceptor (Sadece datayı almak için)
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error("API Hatası:", error);
    return Promise.reject(error);
  },
);

function App() {
  const [activePage, setActivePage] = useState("home");
  const [isAiLoading, setIsAiLoading] = useState(false);
  // OYUN STATE'LERİ
  const [gameState, setGameState] = useState("idle");
  const [countdown, setCountdown] = useState(5);
  const [sessionTime, setSessionTime] = useState(60);
  const [metrics, setMetrics] = useState({
    score: 0,
    missed: 0,
    leftRom: 0,
    rightRom: 0,
    maxLeftRom: 0,
    maxRightRom: 0,
  });

  const metricsRef = useRef(metrics);
  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  // VERİTABANI (DASHBOARD) STATE'LERİ
  const [logs, setLogs] = useState([]);
  const [exerciseHistory, setExerciseHistory] = useState([]);

  // YENİ: ÇOKLU GİRİŞ VE BOOLEAN İLAÇ STATE'İ
  const [logInput, setLogInput] = useState({
    water: "",
    meds: false,
    mood: "",
  });

  // YAPAY ZEKA MODAL STATE'İ
  const [aiInsight, setAiInsight] = useState("");
  const [showAiModal, setShowAiModal] = useState(false);

  // ----------------------------------------------------------------
  // 1. DASHBOARD İLK AÇILIŞ (GET: Hasta Kayıtları ve Oyun Geçmişi)
  // ----------------------------------------------------------------
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        // İki API ucuna aynı anda asenkron istek atıyoruz (Performans için)
        const [patientsRes, exerciseRes] = await Promise.all([
          api.get("/api/patient/records").catch(() => null),
          api.get("/api/exercise/history").catch(() => null),
        ]);

        // 1. Hasta Kayıtlarını (Son 5) Ekrana Formatla (Çoklu veriye uygun)
        if (patientsRes && patientsRes.success && patientsRes.data) {
          const formattedLogs = patientsRes.data.slice(0, 5).map((record) => ({
            id: record.id,
            water: record.water,
            meds: record.meds,
            mood: record.mood,
            time: new Date(record.createdAt).toLocaleTimeString("tr-TR", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          }));
          setLogs(formattedLogs);
        }

        // 2. Oyun Geçmişini (Son 10) Listeye Aktar
        if (exerciseRes && exerciseRes.success && exerciseRes.data) {
          setExerciseHistory(exerciseRes.data.slice(0, 10));
        }
      } catch (error) {
        console.error("Dashboard verileri çekilemedi:", error);
      }
    };

    fetchDashboardData();
  }, [activePage]); // Sayfa her değiştiğinde güncel verileri çeker

  // ----------------------------------------------------------------
  // 2. OYUN BİTİŞİ (POST: Elma Toplama Metriklerini Kaydet)
  // ----------------------------------------------------------------
  const saveExerciseMetrics = async (finalMetrics) => {
    try {
      const totalTargets = finalMetrics.score + finalMetrics.missed;
      const successRate =
        totalTargets > 0 ? (finalMetrics.score / totalTargets) * 100 : 0;

      // Cengizhan'ın Kontratı
      const payload = {
        leftArmSpeed: finalMetrics.maxLeftRom, // Şimdilik esneklik (ROM) hız olarak yollanıyor
        rightArmSpeed: finalMetrics.maxRightRom,
        successRate: Math.round(successRate),
      };

      console.log("📤 Backend'e Oyun Verisi Yollanıyor:", payload);
      await api.post("/api/exercise/metrics", payload);
      console.log("✅ Egzersiz başarıyla kaydedildi!");
    } catch (error) {
      console.error("❌ Egzersiz kayıt hatası:", error);
    }
  };

  // ----------------------------------------------------------------
  // 3. HASTA KAYDI (POST: Çoklu Veri Girişi ve AI Tavsiyesi)
  // ----------------------------------------------------------------
  const handleAddLog = async (e) => {
    e.preventDefault();
    setIsAiLoading(true); // YÜKLEME BAŞLADI

    const payload = {
      water: parseInt(logInput.water) || 0,
      meds: logInput.meds,
      mood: logInput.mood || "Belirtilmedi",
    };

    try {
      const response = await api.post("/api/patient/records", payload);
      if (response && response.success) {
        const newLog = {
          id: response.data?.id || Date.now(),
          water: payload.water,
          meds: payload.meds,
          mood: payload.mood,
          time: new Date().toLocaleTimeString("tr-TR", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };
        setLogs([newLog, ...logs].slice(0, 5));
        setLogInput({ water: "", meds: false, mood: "" });

        if (response.aiAdvice) {
          setAiInsight(response.aiAdvice);
          setShowAiModal(true);
        }
      }
    } catch (error) {
      console.error("❌ Log kayıt hatası:", error);
    } finally {
      setIsAiLoading(false); // YÜKLEME BİTTİ
    }
  };

  // --- OYUN ZAMANLAYICI MANTIĞI ---
  useEffect(() => {
    let timer;
    if (gameState === "countdown" && countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    } else if (gameState === "countdown" && countdown === 0) {
      timer = setTimeout(() => setGameState("playing"), 0);
    } else if (gameState === "playing" && sessionTime > 0) {
      timer = setTimeout(() => setSessionTime(sessionTime - 1), 1000);
    } else if (gameState === "playing" && sessionTime === 0) {
      timer = setTimeout(() => {
        setGameState("finished");
        saveExerciseMetrics(metricsRef.current);
      }, 0);
    }
    return () => clearTimeout(timer);
  }, [gameState, countdown, sessionTime]);

  const handleStart = () => {
    setMetrics({
      score: 0,
      missed: 0,
      leftRom: 0,
      rightRom: 0,
      maxLeftRom: 0,
      maxRightRom: 0,
    });
    setSessionTime(60);
    setCountdown(5);
    setGameState("countdown");
  };

  // ==========================================
  // GÖRÜNÜM 1: ANA SAYFA
  // ==========================================
  const renderHome = () => (
    <div className="min-h-screen bg-gray-950 text-white font-sans flex flex-col">
      <nav className="flex items-center justify-between p-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <img
            src="/favicon.svg"
            alt="Rehbera Logo"
            className="w-10 h-10 animate-pulse"
          />
          <div className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500 tracking-tight leading-none pt-1">
            Rehbera
          </div>
        </div>
      </nav>
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 pt-10 pb-20 max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 text-sm font-medium mb-8">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
          </span>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-8 leading-none">
            {/* İkonu biraz küçültüp hizaladık */}
            <i className="fa-solid fa-circle-info text-[12px]"></i>

            {/* Metne çok hafif bir üst boşluk (pt-[1px]) vererek ikonla tam eşitledik */}
            <span className="pt-[1px]">
              Egzersiz verileriniz klinik panele anlık düşer, Gemini AI
              raporlar.
            </span>
          </div>
        </div>
        <h1 className="text-6xl md:text-7xl font-black text-white mb-6 leading-tight">
          Rehabilitasyonda <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-500">
            Yapay Zeka Devrimi
          </span>
        </h1>
        <p className="text-gray-400 text-lg md:text-xl max-w-2xl mb-12 leading-relaxed">
          Oyunlaştırılmış "Elma Toplama" seansları ve MediaPipe AI iskelet
          takibi ile klinik iyileşmeyi hızlandırın.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
          <button
            onClick={() => setActivePage("game")}
            className="group p-6 bg-gray-900 border border-gray-800 rounded-3xl hover:border-teal-500/50 transition-all shadow-xl"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">
              🎮
            </div>
            <h2 className="text-xl font-bold mb-1">Egzersiz Odasına Git</h2>
          </button>
          <button
            onClick={() => setActivePage("dashboard")}
            className="group p-6 bg-gray-900 border border-gray-800 rounded-3xl hover:border-blue-500/50 transition-all shadow-xl"
          >
            <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">
              📊
            </div>
            <h2 className="text-xl font-bold mb-1">Bakıcı Paneline Git</h2>
          </button>
        </div>
      </main>
    </div>
  );

  // ==========================================
  // GÖRÜNÜM 2: EGZERSİZ ODASI
  // ==========================================
  const renderGame = () => (
    <div className="min-h-screen bg-black text-white p-4 flex flex-col">
      <nav className="flex justify-between items-center mb-4 px-2">
        <button
          onClick={() => {
            setGameState("idle");
            setActivePage("home");
          }}
          className="bg-gray-800 p-2 rounded-full border border-gray-700 hover:bg-gray-700 transition-colors"
        >
          &larr; Çıkış
        </button>
        <div className="text-xl font-bold text-teal-400">
          Rehbera • Seans Odası
        </div>
        <div className="text-2xl font-black text-white bg-gray-900 px-4 py-1 rounded-xl border border-teal-500/30">
          00:{sessionTime < 10 ? `0${sessionTime}` : sessionTime}
        </div>
      </nav>
      <div className="flex-1 flex flex-col lg:flex-row gap-4 overflow-hidden">
        <div className="flex-[3] relative bg-gray-900 rounded-3xl overflow-hidden border-2 border-gray-800 shadow-2xl">
          <CameraStream
            isPaused={gameState !== "playing"}
            onMetricsUpdate={(newM) =>
              setMetrics((prev) => ({
                ...prev,
                ...newM,
                maxLeftRom: Math.max(prev.maxLeftRom, newM.leftRom || 0),
                maxRightRom: Math.max(prev.maxRightRom, newM.rightRom || 0),
              }))
            }
          />
          {gameState === "idle" && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/70 backdrop-blur-md">
              <button
                onClick={handleStart}
                className="bg-teal-500 hover:bg-teal-400 text-black font-black text-3xl px-16 py-8 rounded-full shadow-[0_0_50px_rgba(45,212,191,0.5)] transition-transform hover:scale-105"
              >
                SEANSI BAŞLAT
              </button>
            </div>
          )}
          {gameState === "countdown" && (
            <div className="absolute inset-0 z-10 flex items-center justify-center">
              <h2 className="text-[180px] font-black text-teal-400 animate-bounce drop-shadow-2xl">
                {countdown}
              </h2>
            </div>
          )}
          {gameState === "finished" && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-gray-950/90 backdrop-blur-xl">
              <div className="text-center p-8 border border-teal-500/50 rounded-3xl">
                <h2 className="text-4xl font-black text-teal-400 mb-6">
                  SEANS BİTTİ!
                </h2>
                <p className="text-2xl mb-2">
                  Başarılı Hedef:{" "}
                  <span className="text-teal-400">{metrics.score}</span> |
                  Kaçırılan:{" "}
                  <span className="text-rose-500">{metrics.missed}</span>
                </p>
                <p className="text-xl text-gray-400 mb-8">
                  Max ROM (Esneklik):{" "}
                  {Math.max(metrics.maxLeftRom, metrics.maxRightRom)}°
                </p>
                <button
                  onClick={() => setGameState("idle")}
                  className="bg-white text-black font-bold px-12 py-4 rounded-2xl hover:bg-gray-200 transition-colors"
                >
                  YENİDEN BAŞLAT
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">
                  Vurulan
                </p>
                <p className="text-5xl font-black text-teal-400">
                  {metrics.score}
                </p>
              </div>
              <div className="border-l border-gray-800 pl-4">
                <p className="text-gray-500 text-xs uppercase font-bold mb-1">
                  Kaçan
                </p>
                <p className="text-5xl font-black text-rose-500">
                  {metrics.missed}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800 flex-1">
            <p className="text-gray-500 text-xs uppercase font-bold mb-6">
              Anlık ROM (Esneklik)
            </p>
            <div className="space-y-8">
              <div>
                <div className="flex justify-between mb-2">
                  <span>Sol Kol</span>
                  <span className="text-teal-400">{metrics.leftRom}°</span>
                </div>
                <div className="bg-gray-800 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-teal-500 h-full transition-all"
                    style={{ width: `${(metrics.leftRom / 180) * 100}%` }}
                  ></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <span>Sağ Kol</span>
                  <span className="text-amber-400">{metrics.rightRom}°</span>
                </div>
                <div className="bg-gray-800 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-400 h-full transition-all"
                    style={{ width: `${(metrics.rightRom / 180) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ==========================================
  // GÖRÜNÜM 3: BAKICI PANELİ (DASHBOARD)
  // ==========================================
  const renderDashboard = () => (
    <div className="min-h-screen bg-gray-950 text-white p-6 flex flex-col relative">
      {/* 🚀 AI TAVSİYE MODALI (POP-UP) */}
      {showAiModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-gradient-to-br from-gray-900 to-gray-950 p-8 rounded-3xl border-2 border-teal-500 shadow-[0_0_50px_rgba(20,184,166,0.3)] max-w-lg w-full transform transition-all scale-105">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-2xl font-black text-teal-400 flex items-center gap-3">
                <i className="fa-solid fa-brain"></i> AI Analizi
              </h2>
              <button
                onClick={() => setShowAiModal(false)}
                className="text-gray-500 hover:text-white transition-colors"
              >
                <i className="fa-solid fa-xmark text-xl"></i> X
              </button>
            </div>
            <p className="text-lg text-gray-200 leading-relaxed italic border-l-4 border-teal-500 pl-4 py-2">
              "{aiInsight}"
            </p>
            <button
              onClick={() => setShowAiModal(false)}
              className="mt-8 w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 rounded-xl transition-colors"
            >
              ANLADIM
            </button>
          </div>
        </div>
      )}

      <header className="flex justify-between items-center mb-8 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActivePage("home")}
            className="text-gray-400 hover:text-white bg-gray-900 p-2 rounded-full border border-gray-800"
          >
            &larr; Geri
          </button>
          <h1 className="text-3xl font-bold">Klinik Bakıcı Paneli</h1>
        </div>
        <div className="text-teal-400 font-medium bg-teal-500/10 px-4 py-2 rounded-full border border-teal-500/20">
          Hasta: Hüseyin (Zetora #2026)
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* SOL: FORM (YENİ ÇOKLU GİRİŞ) */}
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
          <h2 className="text-xl font-bold mb-6 text-white">
            Günlük Durum Raporu
          </h2>
          <form onSubmit={handleAddLog} className="space-y-5">
            <div>
              <label className="text-xs text-gray-500 font-bold uppercase mb-2 block">
                Su Tüketimi (ml)
              </label>
              <input
                type="number"
                placeholder="Örn: 250"
                value={logInput.water}
                onChange={(e) =>
                  setLogInput({ ...logInput, water: e.target.value })
                }
                className="w-full bg-black border border-gray-700 p-3 rounded-xl text-white outline-none focus:border-teal-500"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-black/50 rounded-xl border border-gray-800">
              <label className="text-sm font-bold text-gray-300">
                İlaç Alındı mı?
              </label>
              <input
                type="checkbox"
                checked={logInput.meds}
                onChange={(e) =>
                  setLogInput({ ...logInput, meds: e.target.checked })
                }
                className="w-6 h-6 accent-teal-500 cursor-pointer"
              />
            </div>

            <div>
              <label className="text-xs text-gray-500 font-bold uppercase mb-2 block">
                Duygu Durumu / Not
              </label>
              <textarea
                placeholder="Hastanın genel hali nasıl? (Mutlu, yorgun vb.)"
                value={logInput.mood}
                onChange={(e) =>
                  setLogInput({ ...logInput, mood: e.target.value })
                }
                className="w-full bg-black border border-gray-700 p-3 rounded-xl text-white outline-none focus:border-teal-500 h-24 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isAiLoading}
              className={`w-full font-bold py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(20,184,166,0.2)] flex justify-center items-center gap-2 ${
                isAiLoading
                  ? "bg-teal-800 text-gray-400 cursor-not-allowed"
                  : "bg-teal-600 hover:bg-teal-500 text-white"
              }`}
            >
              {isAiLoading ? (
                <>
                  <i className="fa-solid fa-spinner animate-spin"></i> Gemini
                  Analiz Ediyor...
                </>
              ) : (
                "RAPORU GÖNDER"
              )}
            </button>
          </form>
        </div>

        {/* ORTA: HASTA KAYITLARI (GÜNCELLENMİŞ LİSTE) */}
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800 flex flex-col">
          <h2 className="text-xl font-bold mb-6 flex justify-between items-center">
            Son Durum Kayıtları{" "}
            <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">
              Son 5 Kayıt
            </span>
          </h2>
          <div className="flex-1 overflow-y-auto space-y-3">
            {logs.length === 0 ? (
              <p className="text-gray-500 text-center mt-10">
                Kayıt bulunamadı.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="bg-black p-4 rounded-2xl border border-gray-800 flex flex-col gap-2"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        Su: {log.water}ml
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-1 rounded border ${
                          log.meds
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                            : "bg-rose-500/20 text-rose-400 border-rose-500/30"
                        }`}
                      >
                        İlaç: {log.meds ? "ALINDI" : "ALINMADI"}
                      </span>
                    </div>
                    <span className="text-gray-500 text-[10px]">
                      {log.time}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 italic">"{log.mood}"</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* SAĞ: OYUN GEÇMİŞİ (GET) */}
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800 flex flex-col">
          <h2 className="text-xl font-bold mb-6 flex justify-between items-center">
            Egzersiz Analizi{" "}
            <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-full">
              Son 10 Seans
            </span>
          </h2>
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-gray-700">
            {exerciseHistory.length === 0 ? (
              <p className="text-gray-500 text-center mt-10">
                Oyun geçmişi boş.
              </p>
            ) : (
              exerciseHistory.map((ex, index) => (
                <div
                  key={index}
                  className="bg-black p-4 rounded-xl border border-gray-800"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-teal-400 font-bold text-sm">
                      Başarı: %{ex.successRate}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-400">
                    <div>
                      Sol Açı:{" "}
                      <span className="text-white">{ex.leftArmSpeed}°</span>
                    </div>
                    <div>
                      Sağ Açı:{" "}
                      <span className="text-white">{ex.rightArmSpeed}°</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {activePage === "home" && renderHome()}
      {activePage === "game" && renderGame()}
      {activePage === "dashboard" && renderDashboard()}
    </>
  );
}

export default App;

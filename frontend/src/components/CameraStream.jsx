import { useEffect, useRef } from 'react';

const CameraStream = () => {
  // 1. REFS: Verilerin anlık takibi için hafıza birimleri (Render'ı tetiklemez)
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const scoreRef = useRef(0);
  const targetsRef = useRef([]); 
  const lastSpawnTime = useRef(0);

  // HELPER: Rastgele hedef oluşturucu
  const spawnTarget = (width) => ({
    id: Math.random(),
    x: Math.random() * width,
    y: -50,
    radius: 35,
    speed: 3 + Math.random() * 4,
  });

  useEffect(() => {
    // 2. INITIALIZE: MediaPipe Pose modelini kuruyoruz
    poseRef.current = new window.Pose({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    poseRef.current.setOptions({
      modelComplexity: 2,
      smoothLandmarks: true,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    // 3. ON RESULTS: Yapay zekadan her sonuç geldiğinde çalışan ana döngü
    poseRef.current.onResults((results) => {
      if (!canvasRef.current) return;
      const canvasCtx = canvasRef.current.getContext('2d');
      const { width, height } = canvasRef.current;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, width, height);
      
      // Arka plana kamera görüntüsünü çiz
      if (results.image) {
        canvasCtx.drawImage(results.image, 0, 0, width, height);
      }

      // --- OYUN MOTORU (GAME ENGINE) ---
      const now = Date.now();
      if (now - lastSpawnTime.current > 1500) {
        targetsRef.current.push(spawnTarget(width));
        lastSpawnTime.current = now;
      }

      // Hedefleri Güncelle ve Çiz
      targetsRef.current = targetsRef.current.filter(target => {
        target.y += target.speed;
        
        canvasCtx.beginPath();
        canvasCtx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
        canvasCtx.fillStyle = '#f43f5e'; // Kırmızı hedefler
        canvasCtx.fill();
        canvasCtx.shadowBlur = 15;
        canvasCtx.shadowColor = '#f43f5e';
        canvasCtx.closePath();

        return target.y < height; // Ekrandan çıkanları temizle
      });

      // Çarpışma Algılama (Collision Detection)
      if (results.poseLandmarks) {
        const drawing = window.drawingUtils || window;
        const leftWrist = results.poseLandmarks[15];  // Sol Bilek
        const rightWrist = results.poseLandmarks[16]; // Sağ Bilek

        [leftWrist, rightWrist].forEach(wrist => {
          if (wrist && wrist.visibility > 0.6) {
            const wX = wrist.x * width;
            const wY = wrist.y * height;

            targetsRef.current = targetsRef.current.filter(target => {
              const distance = Math.sqrt(Math.pow(target.x - wX, 2) + Math.pow(target.y - wY, 2));
              if (distance < target.radius + 30) {
                scoreRef.current += 10; // HEDEF VURULDU!
                return false; 
              }
              return true;
            });
          }
        });

        // İskeleti en üste çiz (Z-index mantığı)
        drawing.drawConnectors(canvasCtx, results.poseLandmarks, window.POSE_CONNECTIONS,
          { color: '#2dd4bf', lineWidth: 4 });
        drawing.drawLandmarks(canvasCtx, results.poseLandmarks,
          { color: '#fbbf24', lineWidth: 2, radius: 4 });
      }

      // --- SKOR TABLOSUNU ÇİZ (TERS DÖNMEYİ ENGELLEYEN KISIM) ---
      canvasCtx.save();
      canvasCtx.scale(-1, 1);
      canvasCtx.translate(-width, 0);
      canvasCtx.fillStyle = '#ffffff';
      canvasCtx.font = 'bold 36px sans-serif';
      canvasCtx.fillText(`XP: ${scoreRef.current}`, 50, 70);
      canvasCtx.restore();

      canvasCtx.restore();
    });

    // 4. CAMERA LOOP: Kamera akışını başlat
    const runFrame = async () => {
      if (videoRef.current && videoRef.current.readyState >= 2) {
        await poseRef.current.send({ image: videoRef.current });
      }
      requestAnimationFrame(runFrame);
    };

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            requestAnimationFrame(runFrame);
          };
        }
      } catch (err) {
        console.error("Camera access error:", err);
      }
    };

    startCamera();

    return () => { if (poseRef.current) poseRef.current.close(); };
  }, []);

  return (
    <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center">
      <div className="w-full rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(45,212,191,0.3)] border-4 border-teal-500/20 relative bg-black aspect-video">
        <video ref={videoRef} className="hidden" playsInline muted />
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="w-full h-auto transform -scale-x-100" 
        />
        <div className="absolute top-4 right-4 bg-black/60 text-teal-400 px-4 py-2 rounded-full text-sm font-bold backdrop-blur-md border border-teal-500/30">
           Zetora AI Active
        </div>
      </div>
    </div>
  );
};

export default CameraStream;
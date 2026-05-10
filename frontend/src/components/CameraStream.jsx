import { useEffect, useRef } from "react";

const calculateAngle = (a, b, c) => {
  const radians =
    Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) angle = 360 - angle;
  return Math.round(angle);
};

const CameraStream = ({ isPaused, onMetricsUpdate }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const poseRef = useRef(null);
  const scoreRef = useRef(0);
  const missedRef = useRef(0); // Kaçırılanları sayan yeni hafıza
  const targetsRef = useRef([]);
  const lastSpawnTime = useRef(0);
  const anglesRef = useRef({ left: 0, right: 0 });
  const requestRef = useRef(null);

  // Kamera döngüsünün isPaused verisini anlık okuması için taktiksel referans
  const isPausedRef = useRef(isPaused);
  useEffect(() => {
    isPausedRef.current = isPaused;
    // Oyun yeniden başlatıldığında skorları sıfırla
    if (!isPaused) {
      scoreRef.current = 0;
      missedRef.current = 0;
      targetsRef.current = [];
    }
  }, [isPaused]);

  // Hızı Düşürüldü! (Önceden 3+, şimdi 1.5+)
  const spawnTarget = (width) => ({
    id: Math.random(),
    x: Math.random() * width,
    y: -50,
    radius: 35,
    speed: 1.5 + Math.random() * 2, // Yavaşlatılmış hız
  });

  useEffect(() => {
    poseRef.current = new window.Pose({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    poseRef.current.setOptions({
      modelComplexity: 2,
      smoothLandmarks: true,
      minDetectionConfidence: 0.7,
      minTrackingConfidence: 0.7,
    });

    poseRef.current.onResults((results) => {
      if (!canvasRef.current) return;
      const canvasCtx = canvasRef.current.getContext("2d");
      const { width, height } = canvasRef.current;

      canvasCtx.save();
      canvasCtx.clearRect(0, 0, width, height);

      if (results.image) {
        canvasCtx.drawImage(results.image, 0, 0, width, height);
      }

      // SADECE OYUN DEVAM EDİYORSA TOPLARI ÜRET VE HAREKET ETTİR
      if (!isPausedRef.current) {
        const now = Date.now();
        if (now - lastSpawnTime.current > 2000) {
          // Top gelme süresi de 1.5'tan 2 saniyeye çıkarıldı
          targetsRef.current.push(spawnTarget(width));
          lastSpawnTime.current = now;
        }

        targetsRef.current = targetsRef.current.filter((target) => {
          target.y += target.speed;

          canvasCtx.beginPath();
          canvasCtx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
          canvasCtx.fillStyle = "#f43f5e";
          canvasCtx.fill();
          canvasCtx.shadowBlur = 15;
          canvasCtx.shadowColor = "#f43f5e";
          canvasCtx.closePath();

          // EKRANDAN ÇIKAN TOPU "KAÇIRILDI" OLARAK SAY
          if (target.y > height + target.radius) {
            missedRef.current += 1;
            return false; // Sil
          }
          return true;
        });
      }

      if (results.poseLandmarks) {
        const drawing = window.drawingUtils || window;
        const leftWrist = results.poseLandmarks[15];
        const rightWrist = results.poseLandmarks[16];

        if (!isPausedRef.current) {
          [leftWrist, rightWrist].forEach((wrist) => {
            if (wrist && wrist.visibility > 0.85) {
              const wX = wrist.x * width;
              const wY = wrist.y * height;

              targetsRef.current = targetsRef.current.filter((target) => {
                const distance = Math.sqrt(
                  Math.pow(target.x - wX, 2) + Math.pow(target.y - wY, 2),
                );
                if (distance < target.radius + 30) {
                  scoreRef.current += 1; // Artık 1'er 1'er artıyor
                  return false;
                }
                return true;
              });
            }
          });
        }

        const ls = results.poseLandmarks[11]; // Sol Omuz
        const le = results.poseLandmarks[13]; // Sol Dirsek
        const lw = results.poseLandmarks[15]; // Sol Bilek
        const rs = results.poseLandmarks[12]; // Sağ Omuz
        const re = results.poseLandmarks[14]; // Sağ Dirsek
        const rw = results.poseLandmarks[16]; // Sağ Bilek

        // SADECE OYUN OYNANIRKEN AÇILARI HESAPLA VE PANELİ GÜNCELLE
        if (!isPausedRef.current) {
          if (ls && le && lw && ls.visibility > 0.6 && lw.visibility > 0.6) {
            anglesRef.current.left = calculateAngle(ls, le, lw);
          }
          if (rs && re && rw && rs.visibility > 0.6 && rw.visibility > 0.6) {
            anglesRef.current.right = calculateAngle(rs, re, rw);
          }
        } else {
          // OYUN DURDUĞUNDA/BEKLERKEN BARLARI SIFIRLA
          anglesRef.current.left = 0;
          anglesRef.current.right = 0;
        }

        drawing.drawConnectors(
          canvasCtx,
          results.poseLandmarks,
          window.POSE_CONNECTIONS,
          { color: "#2dd4bf", lineWidth: 4 },
        );
        drawing.drawLandmarks(canvasCtx, results.poseLandmarks, {
          color: "#fbbf24",
          lineWidth: 2,
          radius: 4,
        });
      }

      // SKOR TABLOSU
      canvasCtx.save();
      canvasCtx.scale(-1, 1);
      canvasCtx.translate(-width, 0);
      canvasCtx.fillStyle = "#ffffff";
      canvasCtx.font = "bold 36px sans-serif";
      canvasCtx.fillText(`XP: ${scoreRef.current}`, 50, 70);
      canvasCtx.restore();

      canvasCtx.restore();
    });

    const runFrame = async () => {
      if (videoRef.current && videoRef.current.readyState >= 2) {
        await poseRef.current.send({ image: videoRef.current });
      }
      requestRef.current = requestAnimationFrame(runFrame);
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

    const syncInterval = setInterval(() => {
      if (onMetricsUpdate) {
        onMetricsUpdate({
          score: scoreRef.current,
          missed: missedRef.current, // Panale kaçırılan verisini yolla
          leftRom: anglesRef.current.left,
          rightRom: anglesRef.current.right,
        });
      }
    }, 500);

    return () => {
      clearInterval(syncInterval);
      if (poseRef.current) poseRef.current.close();

      // EKLENEN KISIM 1: Sonsuz animasyon döngüsünü (işlemci yükünü) kes
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }

      // EKLENEN KISIM 2: Kameranın donanımsal ışığını ve veri akışını tamamen kapat
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject;
        const tracks = stream.getTracks();
        tracks.forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, []); // Boş dizi kaldı, AI çökmesi engellendi!

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas
        ref={canvasRef}
        width={1280}
        height={720}
        className="w-full h-auto transform -scale-x-100 rounded-3xl"
      />
      <div className="absolute top-4 right-4 bg-black/60 text-teal-400 px-4 py-2 rounded-full text-sm font-bold backdrop-blur-md border border-teal-500/30">
        Zetora Engine v3
      </div>
    </div>
  );
};

export default CameraStream;

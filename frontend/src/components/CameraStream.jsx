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
  const missedRef = useRef(0);
  const targetsRef = useRef([]);
  const lastSpawnTime = useRef(0);
  const anglesRef = useRef({ left: 0, right: 0 });
  const isPausedRef = useRef(isPaused);

  // DONANIM TEMİZLİĞİ İÇİN REFERANSLAR
  const requestRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    isPausedRef.current = isPaused;
    if (!isPaused) {
      scoreRef.current = 0;
      missedRef.current = 0;
      targetsRef.current = [];
    }
  }, [isPaused]);

  const spawnTarget = (width) => ({
    id: Math.random(),
    x: Math.random() * width,
    y: -50,
    radius: 35,
    speed: 1.5 + Math.random() * 2,
  });

  useEffect(() => {
    poseRef.current = new window.Pose({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
    });

    poseRef.current.setOptions({
      modelComplexity: 1, // Performans için 1'e düşürüldü
      smoothLandmarks: true,
      minDetectionConfidence: 0.6,
      minTrackingConfidence: 0.6,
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

      if (!isPausedRef.current) {
        const now = Date.now();
        if (now - lastSpawnTime.current > 2000) {
          targetsRef.current.push(spawnTarget(width));
          lastSpawnTime.current = now;
        }

        targetsRef.current = targetsRef.current.filter((target) => {
          target.y += target.speed;
          canvasCtx.beginPath();
          canvasCtx.arc(target.x, target.y, target.radius, 0, Math.PI * 2);
          canvasCtx.fillStyle = "#f43f5e";
          canvasCtx.fill();
          canvasCtx.closePath();
          if (target.y > height + target.radius) {
            missedRef.current += 1;
            return false;
          }
          return true;
        });

        if (results.poseLandmarks) {
          const drawing = window.drawingUtils || window;
          const leftWrist = results.poseLandmarks[15];
          const rightWrist = results.poseLandmarks[16];

          [leftWrist, rightWrist].forEach((wrist) => {
            if (wrist && wrist.visibility > 0.85) {
              const wX = wrist.x * width;
              const wY = wrist.y * height;
              targetsRef.current = targetsRef.current.filter((target) => {
                const distance = Math.sqrt(
                  Math.pow(target.x - wX, 2) + Math.pow(target.y - wY, 2),
                );
                if (distance < target.radius + 30) {
                  scoreRef.current += 1;
                  return false;
                }
                return true;
              });
            }
          });

          // Açı Hesaplama
          const ls = results.poseLandmarks[11];
          const le = results.poseLandmarks[13];
          const lw = results.poseLandmarks[15];
          const rs = results.poseLandmarks[12];
          const re = results.poseLandmarks[14];
          const rw = results.poseLandmarks[16];

          if (ls && le && lw && ls.visibility > 0.6 && lw.visibility > 0.6)
            anglesRef.current.left = calculateAngle(ls, le, lw);
          if (rs && re && rw && rs.visibility > 0.6 && rw.visibility > 0.6)
            anglesRef.current.right = calculateAngle(rs, re, rw);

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
      }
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
        streamRef.current = stream; // Stream'i referansa al
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current.play();
            requestRef.current = requestAnimationFrame(runFrame);
          };
        }
      } catch (err) {
        console.error("Camera error:", err);
      }
    };

    startCamera();

    const syncInterval = setInterval(() => {
      if (onMetricsUpdate) {
        onMetricsUpdate({
          score: scoreRef.current,
          missed: missedRef.current,
          leftRom: anglesRef.current.left,
          rightRom: anglesRef.current.right,
        });
      }
    }, 500);

    // 🔥 KRİTİK TEMİZLİK BLOĞU
    return () => {
      clearInterval(syncInterval);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (poseRef.current) poseRef.current.close();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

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

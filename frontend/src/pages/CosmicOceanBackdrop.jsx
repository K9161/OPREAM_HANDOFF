import { useEffect, useRef } from "react";

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

export default function CosmicOceanBackdrop({ isDark, reducedMotion }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;

    let width = 0;
    let height = 0;
    let frameId = 0;
    let waveEnergy = 1;
    let time = 0;
    let pointer = { x: -1000, y: -1000 };
    const stars = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.68,
      radius: randomBetween(0.5, 2.2),
      phase: randomBetween(0, Math.PI * 2),
      speed: randomBetween(0.006, 0.018),
      fourPoint: Math.random() > 0.76,
    }));
    const bubbles = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      radius: randomBetween(3, 10),
      speed: randomBetween(0.25, 0.65),
      phase: randomBetween(0, Math.PI * 2),
      wobble: randomBetween(0.3, 1.1),
      opacity: randomBetween(0.12, 0.34),
    }));
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    function resizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function drawStar(star, opacity) {
      const x = star.x * width;
      const y = star.y * height;
      context.fillStyle = isDark
        ? `rgba(224, 251, 252, ${opacity})`
        : `rgba(13, 148, 136, ${opacity * 0.62})`;
      if (!star.fourPoint) {
        context.beginPath();
        context.arc(x, y, star.radius, 0, Math.PI * 2);
        context.fill();
        return;
      }

      context.save();
      context.translate(x, y);
      context.rotate(time * 0.00015 + star.phase);
      context.beginPath();
      for (let point = 0; point < 8; point += 1) {
        const radius = point % 2 === 0 ? star.radius * 2.4 : star.radius * 0.65;
        const angle = (point * Math.PI) / 4;
        if (point === 0) context.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
        else context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.closePath();
      context.fill();
      context.restore();
    }

    function drawMoon() {
      const x = width < 640 ? width * 0.84 : width * 0.83;
      const y = height * 0.17 + Math.sin(time * 0.0007) * 9;
      const tint = isDark ? "0, 245, 212" : "13, 148, 136";
      const glow = context.createRadialGradient(x, y, 4, x, y, 66);
      glow.addColorStop(0, `rgba(${tint}, 0.22)`);
      glow.addColorStop(1, `rgba(${tint}, 0)`);
      context.fillStyle = glow;
      context.beginPath();
      context.arc(x, y, 66, 0, Math.PI * 2);
      context.fill();

      context.strokeStyle = `rgba(${tint}, ${isDark ? 0.42 : 0.3})`;
      context.lineWidth = 1.5;
      context.beginPath();
      context.arc(x, y, 25, 0.25 * Math.PI, 1.75 * Math.PI);
      context.arc(x + 10, y - 4, 21, 1.68 * Math.PI, 0.32 * Math.PI, true);
      context.closePath();
      context.fillStyle = isDark ? "rgba(224, 251, 252, 0.84)" : "rgba(13, 148, 136, 0.72)";
      context.fill();
      context.stroke();
    }

    function drawWaves() {
      waveEnergy += (1 - waveEnergy) * 0.025;
      const layers = [
        { level: 0.8, amplitude: 21, frequency: 0.0045, speed: 0.0007, alpha: 0.13 },
        { level: 0.85, amplitude: 27, frequency: 0.006, speed: -0.0009, alpha: 0.1 },
        { level: 0.91, amplitude: 18, frequency: 0.008, speed: 0.0012, alpha: 0.15 },
      ];

      layers.forEach((layer, index) => {
        const baseY = height * layer.level;
        context.beginPath();
        context.moveTo(0, height);
        for (let x = 0; x <= width + 16; x += 16) {
          const distance = Math.abs(x - pointer.x);
          const ripple = distance < 220 ? Math.cos((distance / 220) * Math.PI / 2) * 15 : 0;
          const y = baseY
            + Math.sin(x * layer.frequency + time * layer.speed + index) * layer.amplitude * waveEnergy
            + Math.cos(x * layer.frequency * 0.5 - time * layer.speed) * 9
            - ripple;
          context.lineTo(x, y);
        }
        context.lineTo(width, height);
        context.closePath();
        context.fillStyle = isDark
          ? `rgba(0, 245, 212, ${layer.alpha})`
          : `rgba(13, 148, 136, ${layer.alpha})`;
        context.fill();
        context.strokeStyle = isDark ? "rgba(0, 245, 212, 0.22)" : "rgba(13, 148, 136, 0.2)";
        context.lineWidth = 1;
        context.stroke();
      });
    }

    function drawFrame(timestamp) {
      time = timestamp;
      context.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        star.phase += star.speed;
        drawStar(star, 0.28 + ((Math.sin(star.phase) + 1) / 2) * 0.58);
      });
      drawMoon();
      drawWaves();

      bubbles.forEach((bubble) => {
        bubble.y -= bubble.speed * (waveEnergy > 1.2 ? 1.3 : 1);
        bubble.phase += 0.015;
        const x = bubble.x + Math.sin(bubble.phase) * bubble.wobble * 13;
        if (bubble.y < -24) {
          bubble.y = height + randomBetween(5, 50);
          bubble.x = Math.random() * width;
        }
        const gradient = context.createRadialGradient(
          x - bubble.radius * 0.35,
          bubble.y - bubble.radius * 0.35,
          1,
          x,
          bubble.y,
          bubble.radius,
        );
        gradient.addColorStop(0, `rgba(255, 255, 255, ${bubble.opacity})`);
        gradient.addColorStop(1, isDark ? "rgba(0, 245, 212, 0.03)" : "rgba(13, 148, 136, 0.02)");
        context.fillStyle = gradient;
        context.strokeStyle = isDark ? "rgba(0, 245, 212, 0.22)" : "rgba(13, 148, 136, 0.2)";
        context.lineWidth = 1;
        context.beginPath();
        context.arc(x, bubble.y, bubble.radius, 0, Math.PI * 2);
        context.fill();
        context.stroke();
      });

      if (!reducedMotion) frameId = window.requestAnimationFrame(drawFrame);
    }

    function handlePointerMove(event) {
      pointer = { x: event.clientX, y: event.clientY };
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    frameId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, [isDark, reducedMotion]);

  return <canvas ref={canvasRef} className="login-cosmic-canvas" aria-hidden="true" />;
}

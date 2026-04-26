import { useEffect, useRef } from 'react';

export default function GrainOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;

    let rafId = 0;
    let lastDraw = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const drawNoise = (timestamp: number) => {
      if (timestamp - lastDraw > 80) {
        lastDraw = timestamp;
        const { width, height } = canvas;
        const imageData = context.createImageData(width, height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const shade = Math.floor(Math.random() * 255);
          data[i] = shade;
          data[i + 1] = shade;
          data[i + 2] = shade;
          data[i + 3] = 10;
        }

        context.putImageData(imageData, 0, 0);
      }

      rafId = window.requestAnimationFrame(drawNoise);
    };

    resize();
    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(drawNoise);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return <canvas ref={canvasRef} className="grain-canvas" aria-hidden="true" />;
}

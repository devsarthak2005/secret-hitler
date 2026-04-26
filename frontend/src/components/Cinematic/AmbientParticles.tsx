import { useEffect, useMemo, useState } from 'react';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';

export default function AmbientParticles() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => setReady(true));
  }, []);

  const options = useMemo(
    () => ({
      fullScreen: { enable: false },
      background: { color: 'transparent' },
      fpsLimit: 24,
      particles: {
        number: { value: 22, density: { enable: true, area: 1400 } },
        color: { value: ['#8f7d75', '#7d6c66', '#9f8c84'] },
        links: { enable: false },
        move: {
          enable: true,
          speed: 0.06,
          direction: 'none' as const,
          random: true,
          straight: false,
          outModes: { default: 'out' as const },
        },
        opacity: {
          value: { min: 0.02, max: 0.08 },
          animation: {
            enable: true,
            speed: 0.12,
            sync: false,
          },
        },
        size: {
          value: { min: 0.5, max: 1.6 },
        },
      },
      detectRetina: true,
      interactivity: {
        events: {
          onHover: { enable: false, mode: 'repulse' as const },
          resize: { enable: true },
        },
      },
    }),
    [],
  );

  if (!ready) return null;

  return (
    <div className="ambient-particles" aria-hidden="true">
      <Particles id="ambient-particles" options={options} />
    </div>
  );
}

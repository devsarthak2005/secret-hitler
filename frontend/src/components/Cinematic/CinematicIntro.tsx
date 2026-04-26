import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { animated, useSpring } from 'react-spring';
import gsap from 'gsap';

interface CinematicIntroProps {
  active: boolean;
  onComplete: () => void;
}

const TITLE = 'SECRET HITLER';

export default function CinematicIntro({ active, onComplete }: CinematicIntroProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<SVGSVGElement | null>(null);

  const [typedTitle, setTypedTitle] = useState('');
  const [showSubtitle, setShowSubtitle] = useState(false);
  const [showCta, setShowCta] = useState(false);

  const ctaSpring = useSpring({
    opacity: showCta ? 1 : 0,
    transform: showCta ? 'translate3d(0,0,0)' : 'translate3d(0,48px,0)',
    config: { mass: 1, tension: 260, friction: 22 },
  });

  useEffect(() => {
    if (!active || !overlayRef.current || !logoRef.current) return;

    setTypedTitle('');
    setShowSubtitle(false);
    setShowCta(false);

    const paths = Array.from(logoRef.current.querySelectorAll('path'));
    paths.forEach((path) => {
      const length = path.getTotalLength();
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
    });

    const timeline = gsap.timeline();
    timeline
      .set(overlayRef.current, { opacity: 0 })
      .to(overlayRef.current, { opacity: 1, duration: 0.7, ease: 'power2.out' })
      .fromTo(
        logoRef.current,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.65, ease: 'power3.out' },
        '-=0.2',
      )
      .to(paths, {
        strokeDashoffset: 0,
        duration: 1.6,
        stagger: 0.15,
        ease: 'power2.inOut',
      })
      .call(() => {
        let idx = 0;
        const interval = window.setInterval(() => {
          idx += 1;
          setTypedTitle(TITLE.slice(0, idx));
          if (idx >= TITLE.length) {
            window.clearInterval(interval);
            setShowSubtitle(true);
            setTimeout(() => setShowCta(true), 250);
          }
        }, 78);
      });

    return () => {
      timeline.kill();
    };
  }, [active]);

  const subtitleAnimation = useMemo(
    () => ({ opacity: showSubtitle ? 1 : 0, y: showSubtitle ? 0 : 10 }),
    [showSubtitle],
  );

  if (!active) return null;

  return (
    <div ref={overlayRef} className="cinematic-overlay" role="dialog" aria-modal="true" aria-label="Game intro">
      <div className="intro-vignette" aria-hidden="true" />

      <div className="cinematic-inner">
        <svg
          ref={logoRef}
          className="cinematic-logo"
          viewBox="0 0 220 160"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M110 18L182 52V100C182 125 156 144 110 154C64 144 38 125 38 100V52L110 18Z" />
          <path d="M110 45L146 72L110 99L74 72L110 45Z" />
          <path d="M74 72H146" />
          <path d="M110 99V130" />
          <path d="M90 122H130" />
          <path d="M104 58L110 65L116 58" />
        </svg>

        <h1 className="cinematic-title">
          {typedTitle}
          <span className="cinematic-cursor">|</span>
        </h1>

        <motion.p className="cinematic-subtitle" animate={subtitleAnimation} transition={{ duration: 0.55 }}>
          5–10 Players · Deception · Strategy
        </motion.p>

        <animated.div style={ctaSpring} className="cinematic-cta-wrap">
          <button className="btn-primary cinematic-cta" onClick={onComplete}>
            Enter The Chamber
          </button>
        </animated.div>
      </div>
    </div>
  );
}

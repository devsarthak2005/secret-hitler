import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import HomePage from './pages/HomePage';
import LobbyPage from './pages/LobbyPage';
import GamePage from './pages/GamePage';
import AmbientParticles from './components/Cinematic/AmbientParticles';
import GrainOverlay from './components/Cinematic/GrainOverlay';
import CinematicIntro from './components/Cinematic/CinematicIntro';

function RouteScene({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="route-scene"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function AppShell() {
  const location = useLocation();
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    if (location.pathname !== '/') {
      setShowIntro(false);
      return;
    }

    const hasSeenIntro = sessionStorage.getItem('sh-intro-seen') === '1';
    setShowIntro(!hasSeenIntro);
  }, [location.pathname]);

  const completeIntro = () => {
    sessionStorage.setItem('sh-intro-seen', '1');
    setShowIntro(false);
  };

  return (
    <>
      <AmbientParticles />
      <GrainOverlay />
      <div className="ambient-vignette" aria-hidden="true" />

      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<RouteScene><HomePage /></RouteScene>} />
          <Route path="/lobby/:code" element={<RouteScene><LobbyPage /></RouteScene>} />
          <Route path="/game/:code" element={<RouteScene><GamePage /></RouteScene>} />
        </Routes>
      </AnimatePresence>

      <CinematicIntro active={showIntro} onComplete={completeIntro} />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;

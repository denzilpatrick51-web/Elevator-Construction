import '../styles/globals.css';
import '../styles/krithika-portfolio.css';
import { useEffect, useRef } from 'react';
import { Allura, Cormorant_Garamond, Manrope } from 'next/font/google';

const allura = Allura({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-allura',
});
const cormorantGaramond = Cormorant_Garamond({
  weight: '600',
  subsets: ['latin'],
  variable: '--font-cormorant-garamond',
});
const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
});
export default function MyApp({ Component, pageProps }) {
  const audioContextRef = useRef(null);

  useEffect(() => {
    const createAudioContext = () => {
      if (typeof window === 'undefined') return null;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }
      return audioContextRef.current;
    };

    const playClickSound = () => {
      const ctx = createAudioContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(900, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.06);
    };

    const handleClick = (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.closest('button, a, .button')) {
        playClickSound();
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  return (
    <div className={`${allura.variable} ${cormorantGaramond.variable} ${manrope.variable}`}>
      <Component {...pageProps} />
    </div>
  );
}

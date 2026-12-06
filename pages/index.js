import Head from 'next/head';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import ServiceCarousel from '../components/ServiceCarousel';
import { serviceCatalog } from '../lib/services';
import edLogo from '../ED_logo_white_shadow.png';

const backgroundSlides = [
  '/home-bg.png',
  '/home-bg2.png',
  '/home-bg3.png',
];

export default function Home() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [serviceProjects, setServiceProjects] = useState([]);

  useEffect(() => {
    let active = true;
    fetch('/api/projects')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load service projects.');
        if (active) setServiceProjects(result.projects || []);
      })
      .catch((error) => console.error('Unable to load homepage service projects.', error));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const greetingTimer = window.setTimeout(() => {
      const greetingPlayedKey = 'elevateWelcomePlayed';
      if (!('speechSynthesis' in window) || sessionStorage.getItem(greetingPlayedKey)) return;
      sessionStorage.setItem(greetingPlayedKey, 'true');

      const greeting = new SpeechSynthesisUtterance('Welcome to Elevate Design Studio.');
      greeting.lang = 'en-US';
      greeting.rate = 0.9;
      greeting.pitch = 1.18;
      greeting.volume = 0.85;

      const voices = window.speechSynthesis.getVoices();
      const feminineVoice = /siri|samantha|aria|ava|jenny|zira|michelle|sara|susan|victoria|karen|moira|tessa|joanna|kimberly|ivy|emma|libby|female/i;
      const voice = voices.find((item) => /samantha/i.test(item.name))
        || voices.find((item) => /^en-US/i.test(item.lang) && feminineVoice.test(item.name))
        || voices.find((item) => /^en/i.test(item.lang) && feminineVoice.test(item.name))
        || voices.find((item) => /google/i.test(item.name) && /^en-US/i.test(item.lang))
        || voices.find((item) => /google/i.test(item.name) && /^en/i.test(item.lang))
        || voices.find((item) => /^en-US/i.test(item.lang))
        || voices.find((item) => /^en/i.test(item.lang));

      if (voice) greeting.voice = voice;
      window.speechSynthesis.speak(greeting);
    }, 700);

    return () => window.clearTimeout(greetingTimer);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveSlide((current) => (current + 1) % backgroundSlides.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frameId = null;
    const sections = Array.from(document.querySelectorAll('.home-luxury main > section, .home-luxury #contact'));
    const targets = Array.from(document.querySelectorAll([
      '.home-luxury .hero-bg-slide',
      '.home-luxury #services .backdrop',
      '.home-luxury #services .card',
      '.home-luxury .portfolio-bg-video',
    ].join(',')));
    const smoothstep = (value) => {
      const progress = Math.max(0, Math.min(1, value));
      return progress * progress * (3 - 2 * progress);
    };

    const updateParallax = () => {
      frameId = null;
      const viewportHalf = window.innerHeight / 2;
      const viewportHeight = window.innerHeight;
      const mobileMotion = window.matchMedia('(max-width: 640px)').matches;

      targets.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const progress = (bounds.top + bounds.height / 2 - viewportHalf) / viewportHalf;
        const offset = Math.max(-18, Math.min(18, -progress * 18));
        element.style.setProperty('--scroll-parallax-offset', `${offset.toFixed(1)}px`);

        if (element.classList.contains('backdrop')) {
          const sectionBounds = element.parentElement.getBoundingClientRect();
          const fadeDistance = window.innerHeight * 0.35;
          const fadeIn = Math.max(0, Math.min(1, (window.innerHeight - sectionBounds.top) / fadeDistance));
          const fadeOut = Math.max(0, Math.min(1, sectionBounds.bottom / fadeDistance));
          const reveal = Math.min(fadeIn, fadeOut);
          const easedReveal = reveal * reveal * (3 - 2 * reveal);
          const section = element.parentElement;
          const exitStart = viewportHeight * 0.72;
          const exitEnd = viewportHeight * 0.05;
          const exitProgress = smoothstep(
            (sectionBounds.bottom - exitEnd) / (exitStart - exitEnd),
          );
          const maxBlur = mobileMotion ? 4 : 8;

          element.style.setProperty('--scroll-reveal-opacity', reveal.toFixed(3));
          element.style.setProperty('--scroll-pop-scale', (0.96 + easedReveal * 0.08).toFixed(3));
          section.style.setProperty('--page-scroll-blur', `${((1 - exitProgress) * maxBlur).toFixed(1)}px`);
        }
      });

      sections.forEach((section) => {
        const bounds = section.getBoundingClientRect();
        const entryStart = viewportHeight * (mobileMotion ? 0.9 : 0.84);
        const entryEnd = viewportHeight * (mobileMotion ? 0.18 : 0.12);
        const exitStart = viewportHeight * (mobileMotion ? 0.64 : 0.72);
        const exitEnd = viewportHeight * 0.05;
        const entryProgress = smoothstep((entryStart - bounds.top) / (entryStart - entryEnd));
        const exitProgress = smoothstep((bounds.bottom - exitEnd) / (exitStart - exitEnd));
        const entryFloor = mobileMotion ? 0.5 : 0.28;
        const exitFloor = mobileMotion ? 0.62 : 0.42;
        const entryOpacity = entryFloor + (1 - entryFloor) * entryProgress;
        const exitOpacity = exitFloor + (1 - exitFloor) * exitProgress;
        const entryBrightness = (mobileMotion ? 0.82 : 0.72)
          + (1 - (mobileMotion ? 0.82 : 0.72)) * entryProgress;
        const exitBrightness = (mobileMotion ? 0.76 : 0.58)
          + (1 - (mobileMotion ? 0.76 : 0.58)) * exitProgress;

        section.style.setProperty('--page-scroll-opacity', Math.min(entryOpacity, exitOpacity).toFixed(3));
        section.style.setProperty('--page-scroll-brightness', Math.min(entryBrightness, exitBrightness).toFixed(3));
      });
    };
    const scheduleParallaxUpdate = () => {
      if (frameId === null) frameId = window.requestAnimationFrame(updateParallax);
    };

    window.addEventListener('scroll', scheduleParallaxUpdate, { passive: true });
    window.addEventListener('resize', scheduleParallaxUpdate);
    scheduleParallaxUpdate();

    return () => {
      window.removeEventListener('scroll', scheduleParallaxUpdate);
      window.removeEventListener('resize', scheduleParallaxUpdate);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      sections.forEach((section) => {
        section.style.removeProperty('--page-scroll-opacity');
        section.style.removeProperty('--page-scroll-brightness');
        section.style.removeProperty('--page-scroll-blur');
      });
    };
  }, []);

  useEffect(() => {
    const revealTargets = document.querySelectorAll([
      '.hero-intro__content > *',
      '.carousel-heading > *',
      '.carousel .card-image',
      '.section-header > *',
      '.team-card .team-role',
      '.team-card h3',
      '.team-card p',
      '.portfolio-card h3',
      '.portfolio-card p',
      '.contact-grid .eyebrow',
      '.contact-grid h2',
      '.contact-details-box',
      '.contact-actions > *',
    ].join(','));

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || !('IntersectionObserver' in window)) {
      revealTargets.forEach((element) => element.classList.add('is-visible'));
      return undefined;
    }

    const siblingCounts = new Map();
    revealTargets.forEach((element) => {
      const group = element.closest(
        '.hero-intro__content, .carousel-heading, .section-header, .team-card, .portfolio-card, .contact-grid, .contact-actions, .card',
      ) || element.parentElement;
      const siblingIndex = siblingCounts.get(group) || 0;
      siblingCounts.set(group, siblingIndex + 1);
      element.style.setProperty('--scroll-reveal-delay', `${Math.min(siblingIndex, 4) * 80}ms`);
      element.classList.add('scroll-reveal');
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-visible', entry.isIntersecting);
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px',
    });

    revealTargets.forEach((element) => observer.observe(element));

    return () => {
      observer.disconnect();
      revealTargets.forEach((element) => {
        element.classList.remove('scroll-reveal', 'is-visible');
        element.style.removeProperty('--scroll-reveal-delay');
      });
    };
  }, []);

  return (
    <>
      <Head>
        <title>Elevate Design Studio | Interiors, Construction & Landscaping</title>
        <meta name="description" content="Luxury interiors, construction, landscaping and properties crafted by Elevate Design Studio." />
      </Head>

      <div className="page-shell home-luxury">
        <SiteHeader />

        <main>
          <section id="top" className="hero-section">
            <div className="hero-intro">
              <div className="hero-intro__content">
                <div className="hero-emblem" aria-label="Elevate Design Studio monogram">
                  <span className="hero-emblem__corner hero-emblem__corner--tl" />
                  <span className="hero-emblem__corner hero-emblem__corner--tr" />
                  <span className="hero-emblem__corner hero-emblem__corner--bl" />
                  <span className="hero-emblem__corner hero-emblem__corner--br" />
                  <Image
                    src={edLogo}
                    alt="ED"
                    className="hero-emblem__image"
                    priority
                  />
                </div>
                <h1 className="hero-title">ELEVATE</h1>
                <p className="hero-kicker">DESIGN STUDIO</p>
                <p className="hero-description">
                  Interiors with soul. Architecture with intent. Spaces that elevate the way you live.
                </p>
                <div className="hero-actions">
                  <Link href="#services" className="luxury-button luxury-button--gold">Explore</Link>
                  <Link href="/contact" className="luxury-button luxury-button--outline">Contact</Link>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-backgrounds" role="img" aria-label="Luxury interior hallway with chandelier and botanical artwork">
                {backgroundSlides.map((slide, index) => (
                  <div
                    key={slide}
                    className={`hero-bg-slide ${index === activeSlide ? 'active' : ''}`}
                    style={{ backgroundImage: `url('${slide}')` }}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="hero-visual__scrim" />
              <div className="hero-categories">
                <span>Interior</span>
                <i aria-hidden="true" />
                <span>Construction</span>
                <i aria-hidden="true" />
                <span>Landscaping</span>
                <i aria-hidden="true" />
                <span>Properties</span>
              </div>
            </div>
          </section>

          <ServiceCarousel id="services" services={serviceCatalog} projects={serviceProjects} />

          <section id="portfolio" className="section portfolio-section">
            <video
              className="portfolio-bg-video"
              autoPlay
              muted
              loop
              playsInline
              poster="/interior/interior-01.png"
            >
              <source src="/interior/gemini_generated_video_ff8bddfc.mp4" type="video/mp4" />
            </video>

            <div className="container portfolio-content">
              <div className="section-header">
                <p className="eyebrow">Featured Projects</p>
                <h2>Spaces built with thoughtful detail and strong design.</h2>
              </div>
            </div>
          </section>

        </main>

        <footer id="contact" className="site-footer luxury-footer">
          <div className="container luxury-footer__content">
            <Image src={edLogo} alt="Elevate Design Studio" className="luxury-footer__logo" />
            <p>Let&apos;s craft something together.</p>
            <a href="https://wa.me/917639992021" target="_blank" rel="noreferrer" className="luxury-button luxury-button--outline">
              WhatsApp us
            </a>
            <small>Elevate Design Studio © 2026</small>
          </div>
        </footer>

        <div className="floating-whatsapp">
          <a href="https://wa.me/917639992021" target="_blank" rel="noreferrer" className="button secondary whatsapp-button">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M17.472 14.382c-.297-.148-1.758-.867-2.03-.967-.272-.1-.47-.148-.67.149-.198.297-.767.966-.94 1.164-.173.198-.347.223-.644.075-.297-.148-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.173.198-.297.297-.495.099-.198.05-.372-.025-.52-.075-.148-.67-1.612-.916-2.206-.242-.579-.487-.5-.67-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.077 4.487.709.306 1.262.489 1.693.626.712.227 1.36.195 1.872.118.571-.085 1.758-.718 2.006-1.413.248-.696.248-1.29.173-1.414-.074-.123-.272-.198-.57-.347m-5.421 7.793h-.001a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.006.789.803-2.96-.235-.376a9.86 9.86 0 011.51-12.807 9.832 9.832 0 0115.877 2.88 9.873 9.873 0 01-8.596 15.566"/>
            </svg>
            WhatsApp
          </a>
        </div>
      </div>
    </>
  );
}

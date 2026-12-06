import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import InteriorScroll from '../components/InteriorScroll';
import KrithikaCard from '../components/KrithikaCard';
import SiteHeader from '../components/SiteHeader';
import styles from '../styles/services.module.css';

export default function Services() {
  const mainRef = useRef(null);
  const heroRef = useRef(null);
  const cards = [
    { title: 'Plan' },
    { title: '3d modelling' },
    { title: 'Interior' },
    { title: 'Landscaping' },
    { title: 'Art and interior decor' },
    { title: 'Renovation' },
  ];

  useEffect(() => {
    const section = heroRef.current;
    if (!section) return undefined;

    let frameId = null;
    const clamp = (value) => Math.min(1, Math.max(0, value));
    const update = () => {
      frameId = null;
      const bounds = section.getBoundingClientRect();
      const scrollable = bounds.height - window.innerHeight;
      const progress = scrollable > 0 ? clamp(-bounds.top / scrollable) : 0;
      section.style.setProperty('--p', progress.toFixed(4));
      section.style.setProperty('--cards', '0');
      section.dataset.phase = 'intro';
    };
    const scheduleUpdate = () => {
      if (frameId === null) frameId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    const main = mainRef.current;
    if (!main) return undefined;

    const revealItems = Array.from(main.querySelectorAll(`.${styles.reveal}`));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || typeof IntersectionObserver === 'undefined') {
      revealItems.forEach((item) => item.classList.add(styles.isVisible));
      return undefined;
    }

    main.classList.add(styles.revealReady);
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(styles.isVisible);
        activeObserver.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });

    revealItems.forEach((item) => observer.observe(item));
    return () => {
      observer.disconnect();
      main.classList.remove(styles.revealReady);
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const main = mainRef.current;
    if (!main) return undefined;
    const sections = Array.from(main.querySelectorAll([
      `.${styles.serviceStory}`,
      '.contact-section',
    ].join(',')));
    let frameId = null;
    let lastScrollY = window.scrollY;
    let direction = 1;

    const smoothstep = (value) => {
      const progress = Math.max(0, Math.min(1, value));
      return progress * progress * (3 - 2 * progress);
    };
    const updateSectionBlur = () => {
      frameId = null;
      const scrollY = window.scrollY;
      if (scrollY < lastScrollY - 1) direction = -1;
      if (scrollY > lastScrollY + 1) direction = 1;
      lastScrollY = scrollY;

      const viewportHeight = window.innerHeight;
      const blurRange = viewportHeight * 0.65;
      const maxBlur = window.matchMedia('(max-width: 640px)').matches ? 4 : 10;

      sections.forEach((section) => {
        const bounds = section.getBoundingClientRect();
        const progress = direction > 0
          ? smoothstep(-bounds.top / blurRange)
          : smoothstep((bounds.top - viewportHeight * 0.55) / (viewportHeight * 0.4));
        section.style.setProperty('--section-exit-blur', `${(progress * maxBlur).toFixed(1)}px`);
      });
    };
    const scheduleUpdate = () => {
      if (frameId === null) frameId = window.requestAnimationFrame(updateSectionBlur);
    };

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate);
    scheduleUpdate();

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      sections.forEach((section) => section.style.removeProperty('--section-exit-blur'));
    };
  }, []);

  return (
    <div className="page-shell services-page">
      <Head>
        <title>Services | Elevate Design Studio</title>
        <meta name="description" content="Explore planning, 3D modelling, interior design, landscaping, art and decor, and renovation services from Elevate Design Studio." />
      </Head>
      <SiteHeader />
      <main ref={mainRef} className={styles.main}>
        <section
          ref={heroRef}
          className={`${styles.hero} ${styles.reveal}`}
          aria-labelledby="services-hero-heading"
          data-phase="intro"
        >
          <div className={styles.heroSticky}>
            <div className={styles.heroGrid}>
              <div className={styles.heroCopy}>
                <p className={styles.heroEyebrow}><span /> Our Services · 2026</p>
                <div className={styles.heroWordTrack} aria-hidden="true">
                  <span className={styles.heroWord}>Services</span>
                </div>
                <div className={styles.heroFade}>
                  <h1 id="services-hero-heading" className={styles.heroTitle}>
                    Design and construction
                    <em>in one seamless experience.</em>
                  </h1>
                  <p className={styles.heroDescription}>
                    From the first conversation to the finishing details, we bring the right people and decisions together to move each project forward.
                  </p>
                  <div className={styles.heroActions}>
                    <Link href="/contact" className={styles.heroPrimary}>Start a conversation <span aria-hidden="true">↗</span></Link>
                    <a href="#services" className={styles.heroSecondary}>Discover our services <span aria-hidden="true">↓</span></a>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.heroStrip} aria-hidden="true">
              <div className={styles.heroStripInner}>
                {[...cards, ...cards].map((card, index) => (
                  <span key={`${card.title}-${index}`}>{card.title}<b>/</b></span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="services" className={styles.services} aria-labelledby="services-overview-heading">
          <header className={`${styles.sectionHeading} ${styles.reveal}`}>
            <div>
              <p className={styles.sectionKicker}>One studio · Six disciplines</p>
              <h2 id="services-overview-heading">Our Services</h2>
            </div>
            <p>From first plan to finishing touches.</p>
          </header>
          <InteriorScroll />
        </section>
        <section id="proprietor" className={styles.proprietorSection} aria-labelledby="proprietor-heading">
          <div className={styles.proprietorInner}>
            <header className={styles.proprietorHeading}>
              <p className={styles.sectionKicker}>Proprietor</p>
              <h2 id="proprietor-heading">Visionary leadership, thoughtful craftsmanship, and trusted partnerships in every project.</h2>
            </header>
            <KrithikaCard />
          </div>
        </section>
        <section id="contact" className={`section contact-section ${styles.enquirySection}`} aria-labelledby="services-contact-heading">
          <div className="container contact-panel">
            <div className={`contact-grid scroll-transition-content ${styles.reveal}`}>
              <div>
                <p className={`eyebrow ${styles.contactEyebrow}`}>Start a conversation</p>
                <h2 id="services-contact-heading">Tell us what you are looking to build.</h2>
              </div>
              <div className="contact-actions"><Link href="/contact" className="button primary">Contact our team</Link></div>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer"><div className="container"><p>Elevate Design Studio © 2026</p></div></footer>
    </div>
  );
}
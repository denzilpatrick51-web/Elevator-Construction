import Head from 'next/head';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import SiteHeader from '../../components/SiteHeader';
import { serviceCatalog } from '../../lib/services';
import styles from '../../styles/service-detail.module.css';

export async function getServerSideProps({ params }) {
  const service = serviceCatalog.find((item) => item.slug === params.slug);
  if (!service) return { notFound: true };
  return { props: { service } };
}

function getDisplayServiceName(name) {
  if (name === '3d modelling') return '3D Modelling';
  if (name === 'Art and interior decor') return 'Art and Interior Decor';
  return name;
}

export default function ServiceDetail({ service }) {
  const [isPointerMoving, setIsPointerMoving] = useState(false);
  const [isArrowHovered, setIsArrowHovered] = useState(false);
  const lastPointerX = useRef(null);
  const pointerIdleTimer = useRef(null);
  const displayName = getDisplayServiceName(service.name);
  const heroDescription = service.heroDescription || service.description;
  const metaDescription = [service.heroDescriptionLead, heroDescription].filter(Boolean).join(' ');
  const serviceIndex = serviceCatalog.findIndex((item) => item.slug === service.slug);
  const serviceNumber = String(serviceIndex + 1).padStart(2, '0');
  const heroImage = `/service-templates/${service.slug}.jpg`;
  const previousService = serviceCatalog[(serviceIndex - 1 + serviceCatalog.length) % serviceCatalog.length];
  const nextService = serviceCatalog[(serviceIndex + 1) % serviceCatalog.length];

  useEffect(() => () => {
    if (pointerIdleTimer.current) window.clearTimeout(pointerIdleTimer.current);
  }, []);

  const handlePointerMove = (event) => {
    if (event.pointerType !== 'mouse') return;
    if (lastPointerX.current !== null) {
      const distance = event.clientX - lastPointerX.current;
      if (Math.abs(distance) > 1) {
        setIsPointerMoving(true);
        if (pointerIdleTimer.current) window.clearTimeout(pointerIdleTimer.current);
        pointerIdleTimer.current = window.setTimeout(() => setIsPointerMoving(false), 700);
      }
    }
    lastPointerX.current = event.clientX;
  };

  const handlePointerLeave = () => {
    lastPointerX.current = null;
    setIsPointerMoving(false);
    setIsArrowHovered(false);
    if (pointerIdleTimer.current) window.clearTimeout(pointerIdleTimer.current);
  };

  return (
    <div className="page-shell">
      <Head>
        <title>{`${displayName} | Elevate Design Studio`}</title>
        <meta name="description" content={metaDescription} />
      </Head>
      <SiteHeader />
      <main className={styles.main}>
        <section
          className={styles.hero}
          aria-labelledby="service-detail-title"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
        >
          <nav className={styles.serviceNav} aria-label="Browse services">
            <Link
              className={`${styles.serviceNavArrow} ${styles.serviceNavPrevious} ${isPointerMoving || isArrowHovered ? styles.serviceNavVisible : ''}`}
              href={`/services/${previousService.slug}`}
              aria-label={`Previous service: ${previousService.name}`}
              onPointerEnter={() => setIsArrowHovered(true)}
              onPointerLeave={() => setIsArrowHovered(false)}
            >
              <span aria-hidden="true">‹</span>
            </Link>
            <Link
              className={`${styles.serviceNavArrow} ${styles.serviceNavNext} ${isPointerMoving || isArrowHovered ? styles.serviceNavVisible : ''}`}
              href={`/services/${nextService.slug}`}
              aria-label={`Next service: ${nextService.name}`}
              onPointerEnter={() => setIsArrowHovered(true)}
              onPointerLeave={() => setIsArrowHovered(false)}
            >
              <span aria-hidden="true">›</span>
            </Link>
          </nav>
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <Link href="/services" className={styles.backLink}>
                <span aria-hidden="true">←</span> All services
              </Link>
              <p className={styles.eyebrow}>
                <span>Elevate / Services</span>
                <span>{serviceNumber} / 06</span>
              </p>
              <h1 id="service-detail-title" className={styles.heroTitle}>{displayName}</h1>
              <p className={styles.heroDescription}>
                {service.heroDescriptionLead && <><strong>{service.heroDescriptionLead}</strong>{' '}</>}
                {heroDescription}
              </p>
              <div className={styles.heroActions}>
                <Link href="/contact" className={styles.heroPrimary}>
                  Start a conversation <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
            <figure className={styles.heroArtwork}>
              <img
                src={heroImage}
                alt={`${displayName} service`}
                loading="eager"
              />
              <figcaption>
                <span>ELEVATE / {serviceNumber}</span>
                <span>Elevate Design Studio</span>
              </figcaption>
            </figure>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container">
          <p>Elevate Design Studio © 2026</p>
        </div>
      </footer>
    </div>
  );
}

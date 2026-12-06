import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import ProjectShowcase from '../components/ProjectShowcase';
import SiteHeader from '../components/SiteHeader';
import { portfolioCategories } from '../lib/portfolio';
import styles from '../styles/our-projects.module.css';

const toUrl = (image) => (typeof image === 'string' ? image : image?.url);

function getImages(project) {
  return [...new Set([project.coverImage, project.image, ...(project.images || [])]
    .map(toUrl)
    .filter(Boolean))];
}

export default function OurProjects() {
  const router = useRouter();
  const galleryRef = useRef(null);
  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('All');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [openProjectIndex, setOpenProjectIndex] = useState(null);

  useEffect(() => {
    if (!router.isReady) return;
    const category = Array.isArray(router.query.category)
      ? router.query.category[0]
      : router.query.category;
    if (category && portfolioCategories.includes(category)) setFilter(category);
  }, [router.isReady, router.query.category]);

  useEffect(() => {
    let active = true;

    async function loadProjects() {
      try {
        const response = await fetch('/api/portfolio-projects');
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load projects.');
        if (!Array.isArray(result.projects)) throw new Error('The project list could not be loaded.');
        if (active) setProjects(result.projects);
      } catch (error) {
        if (active) setLoadError(error.message || 'Unable to load projects.');
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadProjects();
    return () => {
      active = false;
    };
  }, []);

  const galleryProjects = useMemo(
    () => projects.filter((project) => getImages(project).length > 0),
    [projects],
  );
  const visibleProjects = useMemo(
    () => filter === 'All'
      ? galleryProjects
      : galleryProjects.filter((project) => project.category === filter),
    [filter, galleryProjects],
  );

  useEffect(() => {
    const gallery = galleryRef.current;
    if (
      !gallery
      || !('IntersectionObserver' in window)
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) return undefined;

    const tiles = gallery.querySelectorAll('[data-scroll-reveal]');
    if (!tiles.length) return undefined;

    gallery.dataset.scrollReady = 'true';
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add(styles.isVisible);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    tiles.forEach((tile) => observer.observe(tile));

    return () => {
      observer.disconnect();
      delete gallery.dataset.scrollReady;
    };
  }, [visibleProjects]);

  const heroImage = galleryProjects[0] ? getImages(galleryProjects[0])[0] : null;

  function selectFilter(category) {
    setFilter(category);
    setOpenProjectIndex(null);
  }

  return (
    <div className={styles.page}>
      <Head>
        <title>Our Projects | Elevate Design Studio</title>
        <meta
          name="description"
          content="Explore architecture and interior design projects by Elevate Design Studio."
        />
      </Head>
      <SiteHeader />
      <main>
        {/* HERO: full-bleed image and headline */}
        <section className={styles.hero} aria-labelledby="our-projects-title">
          {heroImage && (
            <img className={styles.heroImage} src={heroImage} alt="" aria-hidden="true" />
          )}
          <div className={styles.heroShade} aria-hidden="true" />

          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Selected work · Elevate Design Studio</p>
            <h1 id="our-projects-title">
              We don’t just design spaces,
              <br />
              we design better living
            </h1>
            <p className={styles.intro}>
              Explore spaces shaped with intention. Select a project to view its full gallery and details.
            </p>
            <Link className={styles.backLink} href="/portfolio">← Back to portfolio</Link>
          </div>

        </section>

        {/* STICKY GLASS FILTER BAR */}
        <div className={styles.filterWrap}>
          <div className={styles.filters} role="group" aria-label="Filter projects by category">
            {['All', ...portfolioCategories].map((category) => (
              <button
                type="button"
                key={category}
                aria-pressed={filter === category}
                onClick={() => selectFilter(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* TILE GRID */}
        <section ref={galleryRef} className={styles.gallerySection} aria-label="Project gallery">
          {isLoading && <p className={styles.status} role="status">Loading projects…</p>}
          {loadError && <p className={styles.error} role="alert">{loadError}</p>}
          {!isLoading && !loadError && visibleProjects.length === 0 && (
            <p className={styles.status}>No projects published in this category yet.</p>
          )}
          {visibleProjects.length > 0 && (
            <div className={styles.grid}>
              {visibleProjects.map((project, index) => {
                const image = getImages(project)[0];
                return (
                  <button
                    className={styles.tile}
                    key={project.id}
                    type="button"
                    data-scroll-reveal
                    style={{ '--reveal-delay': `${Math.min(index, 6) * 90}ms` }}
                    onClick={() => setOpenProjectIndex(index)}
                    aria-label={`View project details: ${project.title}`}
                  >
                    <img src={image} alt={`${project.title} project preview`} loading="lazy" />
                    <span className={styles.tileShade} aria-hidden="true" />
                    <span className={styles.tileCopy}>
                      <span className={styles.title}>{project.title}</span>
                      <span className={styles.description}>
                        {project.shortDescription
                          || `${project.category}${project.year ? ` · ${project.year}` : ''}`}
                      </span>
                      <span className={styles.viewLabel}>View project <span aria-hidden="true">↗</span></span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <footer className="site-footer pf-site-footer">
        <div className="container"><p>Elevate Design Studio © 2026</p></div>
      </footer>
      {visibleProjects.length > 0 && (
        <ProjectShowcase
          projects={visibleProjects}
          showRail={false}
          openProjectIndex={openProjectIndex}
          onClose={() => setOpenProjectIndex(null)}
        />
      )}
    </div>
  );
}

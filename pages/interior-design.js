import Head from 'next/head';
import { useEffect, useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import { getServiceName } from '../lib/services';

const defaultProjects = [];

export default function InteriorDesign() {
  const [projects, setProjects] = useState(defaultProjects);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/projects')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load interior projects.');
        if (active) setProjects((result.projects || []).filter((project) => getServiceName(project.service) === 'Interior'));
      })
      .catch((error) => console.error('Unable to load interior projects.', error))
      .finally(() => { active = false; });
    return () => { active = false; };
  }, []);

  const openGallery = (projectIndex, imageIndex) => {
    setActiveProject(projectIndex);
    setActiveIndex(imageIndex);
    setIsGalleryOpen(true);
  };

  const closeGallery = () => setIsGalleryOpen(false);

  const showNext = () =>
    setActiveIndex((current) => (current + 1) % projects[activeProject].images.length);

  const showPrev = () =>
    setActiveIndex((current) =>
      (current - 1 + projects[activeProject].images.length) % projects[activeProject].images.length
    );

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!isGalleryOpen) return;
      if (event.key === 'Escape') setIsGalleryOpen(false);
      if (event.key === 'ArrowRight') setActiveIndex((current) => (current + 1) % projects[activeProject].images.length);
      if (event.key === 'ArrowLeft')
        setActiveIndex((current) =>
          (current - 1 + projects[activeProject].images.length) % projects[activeProject].images.length
        );
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('keydown', handleKeyDown);
      }
    };
  }, [isGalleryOpen, activeProject, projects]);

  const currentProject = projects[activeProject] || defaultProjects[0];

  return (
    <>
      <Head>
        <title>Interior Design Projects | Elevate Design Studio</title>
        <meta
          name="description"
          content="Explore interior design projects from Elevate Design Studio, including salons, living spaces, and premium interior transformations."
        />
        <meta name="theme-color" content="#06070a" />
        <link rel="icon" href="/elevate-logo.png" />
      </Head>

      <div className="page-shell">
        <SiteHeader />

        <main>
          <section className="section interior-hero-section">
            <div className="container">
              <div className="section-header">
                <p className="eyebrow">Interior Design</p>
                <h2>Interior projects that elevate mood, texture, and function.</h2>
              </div>
              <p className="section-copy">
                Discover a curated selection of interior design work featuring salon fit-outs, intimate lounge spaces,
                and refined detailing for luxury environments.
              </p>
            </div>
          </section>

          <section id="projects" className="section project-section">
            <div className="container project-section-container">
              {projects.map((project, projectIndex) => (
                <article key={projectIndex} className="project-card">
                  <div className="project-card-content">
                    <h3>{project.title}</h3>
                    <p>{project.description}</p>
                  </div>
                  <div className="project-gallery">
                    {project.images.slice(0, 6).map((image, imageIndex) => (
                      <button
                        key={`${projectIndex}-${imageIndex}`}
                        type="button"
                        className="project-image-button"
                        onClick={() => openGallery(projectIndex, imageIndex)}
                        aria-label={`View ${project.title} image ${imageIndex + 1}`}
                      >
                        <img
                          src={image}
                          alt={`${project.title} image ${imageIndex + 1}`}
                          className="project-image"
                        />
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>

          {isGalleryOpen && (
            <div className="gallery-modal" role="dialog" aria-modal="true">
              <button type="button" className="gallery-close" onClick={closeGallery} aria-label="Close slideshow">
                ×
              </button>
              <button type="button" className="gallery-nav gallery-nav-prev" onClick={showPrev} aria-label="Previous image">
                ‹
              </button>
              <div className="gallery-content">
                <img
                  src={currentProject.images[activeIndex]}
                  alt={`${currentProject.title} image ${activeIndex + 1}`}
                  className="gallery-image"
                />
                <div className="gallery-caption">
                  <h3>{currentProject.title}</h3>
                  <p>{currentProject.description}</p>
                </div>
              </div>
              <button type="button" className="gallery-nav gallery-nav-next" onClick={showNext} aria-label="Next image">
                ›
              </button>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

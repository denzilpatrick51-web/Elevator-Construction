import { useEffect, useState } from 'react';

function videoEmbedUrl(value) {
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
    if (url.hostname.endsWith('youtube.com')) {
      const id = url.searchParams.get('v') || url.pathname.match(/\/embed\/([^/]+)/)?.[1];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : '';
    }
    if (url.hostname.endsWith('vimeo.com')) {
      const id = url.pathname.split('/').filter(Boolean).pop();
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : '';
    }
  } catch {
    return '';
  }
  return '';
}

function ProjectLightbox({ project, activeImage, onClose, onChange }) {
  const images = project.images || [];

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') onChange((activeImage - 1 + images.length) % images.length);
      if (event.key === 'ArrowRight') onChange((activeImage + 1) % images.length);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeImage, images.length, onChange, onClose]);

  return (
    <div className="project-lightbox" role="dialog" aria-modal="true" aria-label={`${project.title} photo gallery`} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <button className="project-lightbox-close" type="button" onClick={onClose} aria-label="Close gallery">×</button>
      {images.length > 1 && <button className="project-lightbox-nav project-lightbox-prev" type="button" onClick={() => onChange((activeImage - 1 + images.length) % images.length)} aria-label="Previous image">‹</button>}
      <figure className="project-lightbox-figure">
        <img src={images[activeImage]} alt={`${project.title}, image ${activeImage + 1}`} />
        <figcaption>{project.title} · {activeImage + 1} of {images.length}</figcaption>
      </figure>
      {images.length > 1 && <button className="project-lightbox-nav project-lightbox-next" type="button" onClick={() => onChange((activeImage + 1) % images.length)} aria-label="Next image">›</button>}
    </div>
  );
}

export default function ServiceProjectSection({ service, projects, isLoading, sectionId = service.slug }) {
  const [activeProject, setActiveProject] = useState(0);
  const [activeImage, setActiveImage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const currentProject = projects[activeProject];
  const images = currentProject?.images || [];

  useEffect(() => {
    setActiveProject(0);
    setActiveImage(0);
  }, [projects]);

  useEffect(() => {
    if (isPaused || isLightboxOpen || projects.length < 2) return undefined;
    const interval = window.setInterval(() => {
      setActiveProject((current) => (current + 1) % projects.length);
      setActiveImage(0);
    }, 7000);
    return () => window.clearInterval(interval);
  }, [isPaused, isLightboxOpen, projects.length]);

  const pauseSlideshow = () => setIsPaused(true);
  const changeProject = (direction) => {
    pauseSlideshow();
    setActiveProject((current) => (current + direction + projects.length) % projects.length);
    setActiveImage(0);
  };
  const changeImage = (direction) => {
    pauseSlideshow();
    setActiveImage((current) => (current + direction + images.length) % images.length);
  };
  const setLightboxImage = (index) => {
    setActiveImage(index);
  };
  const startTouch = (event) => setTouchStart(event.touches[0].clientX);
  const endTouch = (event) => {
    if (touchStart === null) return;
    const delta = event.changedTouches[0].clientX - touchStart;
    if (Math.abs(delta) > 48) changeProject(delta < 0 ? 1 : -1);
    setTouchStart(null);
  };

  return (
    <section className="service-project-section" id={sectionId} aria-labelledby={`${sectionId}-title`}>
      <div className="container scroll-transition-content">
        <div className="service-project-heading">
          <div>
            <p className="eyebrow">Service projects</p>
            <h2 id={`${sectionId}-title`}>{service.name}</h2>
            <p className="section-copy">{service.description}</p>
          </div>
          <span className="service-project-count">{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
        </div>

        {isLoading ? (
          <div className="service-empty-state"><p>Loading project gallery…</p></div>
        ) : projects.length === 0 ? (
          <div className="service-empty-state">
            <h3>Projects coming soon.</h3>
            <p>We’re currently preparing our latest {service.name.toLowerCase()} work.</p>
          </div>
        ) : (
          <div className="service-project-content" aria-live="polite">
            <div className="service-project-media">
              {images.length > 0 ? (
                <div className="service-project-image-frame" onTouchStart={startTouch} onTouchEnd={endTouch}>
                  <button className="service-project-image-open" type="button" onClick={() => { pauseSlideshow(); setIsLightboxOpen(true); }} aria-label={`Open ${currentProject.title} image gallery`}>
                    <img src={images[activeImage]} alt={`${currentProject.title}, image ${activeImage + 1}`} />
                  </button>
                  {images.length > 1 && (
                    <div className="service-image-controls">
                      <button type="button" className="gallery-control" onClick={() => changeImage(-1)} aria-label="Previous project image">‹</button>
                      <span>{activeImage + 1} / {images.length}</span>
                      <button type="button" className="gallery-control" onClick={() => changeImage(1)} aria-label="Next project image">›</button>
                    </div>
                  )}
                </div>
              ) : <div className="service-project-image-frame service-project-no-image">Image unavailable</div>}
              {images.length > 1 && (
                <div className="service-project-thumbnails" aria-label="Project images">
                  {images.map((image, index) => (
                    <button key={`${image}-${index}`} type="button" className={index === activeImage ? 'active' : ''} onClick={() => { pauseSlideshow(); setActiveImage(index); }} aria-label={`Show image ${index + 1}`} aria-pressed={index === activeImage}>
                      <img src={image} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <article className="service-project-details">
              <p className="portfolio-category">{currentProject.clientType || service.name}{currentProject.year ? ` · ${currentProject.year}` : ''}</p>
              <h3>{currentProject.title}</h3>
              <p className="service-project-short-description">{currentProject.shortDescription}</p>
              <p className="section-copy">{currentProject.description}</p>
              {currentProject.location && <p className="service-project-location">{currentProject.location}</p>}
              {currentProject.video && (
                <div className="service-project-video">
                  <h4>Project video</h4>
                  {videoEmbedUrl(currentProject.video) ? (
                    <iframe src={videoEmbedUrl(currentProject.video)} title={`${currentProject.title} project video`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
                  ) : (
                    <video src={currentProject.video} controls preload="metadata" aria-label={`${currentProject.title} project video`} />
                  )}
                </div>
              )}
              {projects.length > 1 && (
                <div className="service-project-controls">
                  <button type="button" className="gallery-control" onClick={() => changeProject(-1)} aria-label={`Previous ${service.name} project`}>‹</button>
                  <div className="service-project-dots" role="group" aria-label={`${service.name} projects`}>
                    {projects.map((project, index) => (
                      <button key={project.id} type="button" className={index === activeProject ? 'active' : ''} onClick={() => { pauseSlideshow(); setActiveProject(index); setActiveImage(0); }} aria-label={`Show project ${project.title}`} aria-pressed={index === activeProject} />
                    ))}
                  </div>
                  <button type="button" className="gallery-control" onClick={() => changeProject(1)} aria-label={`Next ${service.name} project`}>›</button>
                  <button type="button" className="service-autoplay-toggle" onClick={() => setIsPaused((current) => !current)}>{isPaused ? 'Play' : 'Pause'}</button>
                </div>
              )}
            </article>
          </div>
        )}
      </div>
      {isLightboxOpen && currentProject && <ProjectLightbox project={currentProject} activeImage={activeImage} onClose={() => setIsLightboxOpen(false)} onChange={setLightboxImage} />}
    </section>
  );
}
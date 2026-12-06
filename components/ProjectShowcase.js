import { useEffect, useRef, useState } from 'react';
import styles from '../styles/project-showcase.module.css';

const toUrl = (image) => (typeof image === 'string' ? image : image?.url);

function getImages(project) {
  const all = [project.coverImage, project.image, ...(project.images || [])]
    .map(toUrl)
    .filter(Boolean);
  return [...new Set(all)];
}

function videoEmbedUrl(value) {
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be') {
      return `https://www.youtube-nocookie.com/embed/${url.pathname.slice(1)}`;
    }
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

export default function ProjectShowcase({
  projects = [],
  showRail = true,
  openProjectIndex = null,
  onClose,
}) {
  const items = projects
    .map((project) => ({ project, images: getImages(project) }))
    .filter((item) => item.images.length > 0);
  const [active, setActive] = useState(null);
  const [photo, setPhoto] = useState(0);
  const dialogRef = useRef(null);
  const imageRef = useRef(null);
  const imageSwipeStart = useRef(null);
  const lastImageWheel = useRef(0);
  const isOpen = active !== null;
  const current = isOpen ? items[active] : null;

  useEffect(() => {
    if (openProjectIndex === null || openProjectIndex < 0 || openProjectIndex >= items.length) {
      return;
    }
    setActive(openProjectIndex);
    setPhoto(0);
  }, [openProjectIndex, items.length]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const previousOverflow = document.body.style.overflow;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  function open(index) {
    setActive(index);
    setPhoto(0);
  }

  function step(direction) {
    setActive((index) => (index + direction + items.length) % items.length);
    setPhoto(0);
  }

  function stepPhoto(direction) {
    if (!current || current.images.length < 2) return;
    setPhoto((index) => (index + direction + current.images.length) % current.images.length);
  }

  function handleImagePointerDown(event) {
    imageSwipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function handleImagePointerUp(event) {
    const start = imageSwipeStart.current;
    imageSwipeStart.current = null;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    stepPhoto(deltaX < 0 ? 1 : -1);
  }

  function handleImageWheel(event) {
    if (!current || current.images.length < 2) return;

    const delta = event.shiftKey
      ? event.deltaY
      : Math.abs(event.deltaX) >= Math.abs(event.deltaY)
        ? event.deltaX
        : 0;
    if (Math.abs(delta) < 24) return;

    event.preventDefault();
    const now = Date.now();
    if (now - lastImageWheel.current < 350) return;
    lastImageWheel.current = now;
    stepPhoto(delta > 0 ? 1 : -1);
  }

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return undefined;

    image.addEventListener('wheel', handleImageWheel, { passive: false });
    return () => image.removeEventListener('wheel', handleImageWheel);
  }, [handleImageWheel]);

  function handleKeyDown(event) {
    if (items.length < 2) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      step(1);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      step(-1);
    }
  }

  if (items.length === 0) {
    return <p className={styles.empty}>Project images are coming soon.</p>;
  }

  return (
    <>
      {showRail && (
        <ul className={styles.rail} aria-label="Service projects">
          {items.map(({ project, images }, index) => (
            <li key={project.id || index} className={styles.slot}>
              <button type="button" className={styles.card} onClick={() => open(index)}>
                <img src={images[0]} alt="" loading="lazy" />
                <span>{project.title || `Project ${index + 1}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <dialog
          ref={dialogRef}
          className={styles.dialog}
          aria-labelledby="project-detail-title"
          onClose={() => {
            setActive(null);
            onClose?.();
          }}
          onKeyDown={handleKeyDown}
        >
          <div
            key={current.images[photo]}
            className={styles.backdrop}
            style={{ backgroundImage: `url(${JSON.stringify(current.images[photo])})` }}
            aria-hidden="true"
          />
          <button
            type="button"
            className={styles.close}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close project details"
          >
            Close ✕
          </button>

          <div className={styles.detail}>
            <div className={styles.gallery}>
              <div className={styles.galleryFrame}>
                <img
                  ref={imageRef}
                  key={current.images[photo]}
                  className={styles.stage}
                  src={current.images[photo]}
                  alt={`${current.project.title || 'Project'}, image ${photo + 1}`}
                  draggable="false"
                  onPointerDown={handleImagePointerDown}
                  onPointerUp={handleImagePointerUp}
                  onPointerCancel={() => {
                    imageSwipeStart.current = null;
                  }}
                />
                {current.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className={`${styles.galleryArrow} ${styles.galleryPrevious}`}
                      onClick={() => stepPhoto(-1)}
                      aria-label="Previous project image"
                    >
                      ←
                    </button>
                    <span className={styles.galleryCount}>
                      {photo + 1} / {current.images.length}
                    </span>
                    <button
                      type="button"
                      className={`${styles.galleryArrow} ${styles.galleryNext}`}
                      onClick={() => stepPhoto(1)}
                      aria-label="Next project image"
                    >
                      →
                    </button>
                  </>
                )}
              </div>
              {current.images.length > 1 && (
                <div className={styles.thumbs} aria-label="Project images">
                  {current.images.map((url, index) => (
                    <button
                      type="button"
                      key={url}
                      aria-label={`Show image ${index + 1}`}
                      aria-pressed={index === photo}
                      onClick={() => setPhoto(index)}
                    >
                      <img src={url} alt="" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.info}>
              <p className={styles.count}>{active + 1} / {items.length}</p>
              <h2 id="project-detail-title">{current.project.title || 'Untitled project'}</h2>
              {(current.project.clientType || current.project.year) && (
                <p className={styles.meta}>
                  {current.project.clientType || 'Project'}
                  {current.project.year ? ` · ${current.project.year}` : ''}
                </p>
              )}
              {current.project.shortDescription && <p>{current.project.shortDescription}</p>}
              {current.project.description && <p>{current.project.description}</p>}
              {current.project.location && (
                <p className={styles.location}>{current.project.location}</p>
              )}

              {current.project.video && (
                <div className={styles.video}>
                  <h3>Project video</h3>
                  {videoEmbedUrl(current.project.video) ? (
                    <iframe
                      src={videoEmbedUrl(current.project.video)}
                      title={`${current.project.title || 'Project'} video`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={current.project.video}
                      controls
                      preload="metadata"
                      aria-label={`${current.project.title || 'Project'} video`}
                    />
                  )}
                </div>
              )}

              {items.length > 1 && (
                <div className={styles.nav}>
                  <button type="button" onClick={() => step(-1)}>← Previous</button>
                  <button type="button" onClick={() => step(1)}>Next →</button>
                </div>
              )}
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}

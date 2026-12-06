import { useEffect, useRef, useState } from 'react';
import styles from '../styles/service-rail.module.css';

const PER_PAGE = 4;

export default function ServiceRail({ items = [], open, heading = '' }) {
  const [page, setPage] = useState(0);
  const [hover, setHover] = useState({ active: null, previous: null });
  const [expanded, setExpanded] = useState(false);
  const cursorRef = useRef(null);
  const closeRef = useRef(null);
  const cardRefs = useRef([]);
  const wasExpanded = useRef(false);

  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const safePage = Math.min(page, pages - 1);
  const start = safePage * PER_PAGE;
  const visible = items.slice(start, start + PER_PAGE);
  const { active, previous } = hover;
  const current = active === null ? null : visible[active];
  const isOpen = expanded && Boolean(current);

  const activate = (index) => {
    setHover((state) => (
      state.active === index ? state : { active: index, previous: state.active }
    ));
  };

  const changePage = (step) => {
    setExpanded(false);
    setHover({ active: null, previous: null });
    setPage((safePage + step + pages) % pages);
  };

  useEffect(() => {
    if (isOpen && !wasExpanded.current) {
      closeRef.current?.focus({ preventScroll: true });
    } else if (!isOpen && wasExpanded.current) {
      cardRefs.current[active]?.focus({ preventScroll: true });
    }
    wasExpanded.current = isOpen;
  }, [active, isOpen]);

  const moveCursor = (event) => {
    const element = cursorRef.current;
    if (!element || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    element.style.opacity = 1;
    element.style.transform = `translate(${event.clientX - bounds.left}px, ${event.clientY - bounds.top}px)`;
  };

  const nextIndex = isOpen ? (active + 1) % visible.length : 0;

  if (items.length === 0) {
    return <p className={styles.empty}>Project images are coming soon.</p>;
  }

  return (
    <section
      className={`${styles.stage} ${isOpen ? styles.expanded : ''}`}
      style={{ '--count': visible.length || 1 }}
      aria-label={heading ? undefined : 'Service projects'}
      aria-labelledby={heading ? 'service-projects-heading' : undefined}
      onPointerMove={moveCursor}
      onPointerLeave={() => {
        if (cursorRef.current) cursorRef.current.style.opacity = 0;
        if (!isOpen) {
          setHover((state) => ({ active: null, previous: state.active }));
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setExpanded(false);
      }}
    >
      {visible.map(({ project, images }, index) => (
        <div
          key={project.id || start + index}
          className={[
            styles.layer,
            index === active ? styles.active : '',
            index === previous && index !== active ? styles.leaving : '',
          ].join(' ')}
          style={{ '--i': index }}
          aria-hidden="true"
        >
          <img src={images[0]} alt="" />
        </div>
      ))}

      <ul className={styles.columns} aria-label="Project selection">
        {visible.map(({ project }, index) => (
          <li key={project.id || start + index}>
            <button
              ref={(element) => {
                cardRefs.current[index] = element;
              }}
              type="button"
              className={styles.column}
              onPointerEnter={() => !isOpen && activate(index)}
              onFocus={() => !isOpen && activate(index)}
              onClick={() => {
                activate(index);
                setExpanded(true);
              }}
            >
              <span>{project.title || `Project ${start + index + 1}`}</span>
            </button>
          </li>
        ))}
      </ul>

      <header className={styles.header}>
        {heading && <h2 id="service-projects-heading">{heading}</h2>}
        {pages > 1 && !isOpen && (
          <div className={styles.pager}>
            <button type="button" onClick={() => changePage(-1)} aria-label="Previous projects">
              ←
            </button>
            <span>{safePage + 1} / {pages}</span>
            <button type="button" onClick={() => changePage(1)} aria-label="Next projects">
              →
            </button>
          </div>
        )}
      </header>

      {isOpen && (
        <div className={styles.detail} key={start + active}>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            onClick={() => setExpanded(false)}
          >
            ✕ Close
          </button>

          {visible.length > 1 && (
            <button
              type="button"
              className={styles.next}
              onClick={() => activate(nextIndex)}
              aria-label="Next project"
            >
              <img src={visible[nextIndex].images[0]} alt="" />
            </button>
          )}

          <h3>{current.project.title || `Project ${start + active + 1}`}</h3>

          <div className={styles.info}>
            <button type="button" onClick={() => open(start + active)}>
              View project →
            </button>
          </div>
        </div>
      )}

      <span ref={cursorRef} className={styles.cursor} aria-hidden="true">✱</span>
    </section>
  );
}

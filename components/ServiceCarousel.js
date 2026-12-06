import { useEffect, useRef, useState } from 'react';
import { getServiceName } from '../lib/services';

const serviceTemplateImages = {
  plan: '/service-templates/plan.jpg',
  '3d-modelling': '/service-templates/3d-modelling.jpg',
  interior: '/service-templates/interior.jpg',
  landscaping: '/service-templates/landscaping.jpg',
  'art-interior-decor': '/service-templates/art-interior-decor.jpg',
  renovation: '/service-templates/renovation.jpg',
};

function getImage(projects, name) {
  for (const project of projects) {
    if (getServiceName(project.service) !== name) continue;
    const image = project.coverImage || project.image || project.images?.[0];
    const url = typeof image === 'string' ? image : image?.url;
    if (url) return url;
  }
  return null;
}

export default function ServiceCarousel({ id, services, projects, showBackdrop = true }) {
  const [active, setActive] = useState(0);
  const [previousImage, setPreviousImage] = useState(null);
  const [isPointerMoving, setIsPointerMoving] = useState(false);
  const [isArrowHovered, setIsArrowHovered] = useState(false);
  const startX = useRef(null);
  const lastPointerX = useRef(null);
  const pointerIdleTimer = useRef(null);
  const lastWheelAt = useRef(0);
  const backdropTimer = useRef(null);
  const total = services.length;

  useEffect(() => () => {
    if (backdropTimer.current) window.clearTimeout(backdropTimer.current);
    if (pointerIdleTimer.current) window.clearTimeout(pointerIdleTimer.current);
  }, []);

  if (!total) return null;

  const imageForService = (index) => {
    const service = services[index];
    return serviceTemplateImages[service.slug] || getImage(projects, service.name);
  };

  const move = (step) => {
    const nextIndex = (active + step + total) % total;
    setPreviousImage(imageForService(active));
    setActive(nextIndex);
    if (backdropTimer.current) window.clearTimeout(backdropTimer.current);
    backdropTimer.current = window.setTimeout(() => setPreviousImage(null), 750);
  };

  const handleArrowClick = (step) => {
    move(step);
    lastPointerX.current = null;
  };

  const handleWheel = (event) => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    const now = Date.now();
    if (Math.abs(delta) < 20 || now - lastWheelAt.current < 550) return;
    lastWheelAt.current = now;
    move(delta > 0 ? 1 : -1);
  };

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

  const getOffset = (index) => {
    let offset = (index - active + total) % total;
    if (offset > total / 2) offset -= total;
    return offset;
  };

  const select = (index) => {
    setActive(index);
    window.location.assign(`/services/${services[index].slug}`);
  };

  const activeTemplateImage = serviceTemplateImages[services[active].slug];
  const activeImage = imageForService(active);

  return (
    <section
      id={id}
      className="section carousel"
      aria-label="Browse our services"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
    >
      <div className="carousel-heading">
        <p className="eyebrow">Our Services</p>
        <h2>Design and construction in one seamless experience.</h2>
      </div>

      {showBackdrop && activeImage && (
        <div className="backdrop" aria-hidden="true">
          {previousImage && (
            <span
              key={`outgoing-${activeImage}`}
              className="backdrop-layer backdrop-layer--outgoing"
              style={{ backgroundImage: `url("${previousImage}")` }}
            />
          )}
          <span
            key={`incoming-${activeImage}`}
            className={`backdrop-layer ${previousImage ? 'backdrop-layer--incoming' : ''}`}
            style={{ backgroundImage: `url("${activeImage}")` }}
          />
        </div>
      )}

      <div
        className="stage"
        onWheel={handleWheel}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onTouchStart={(event) => {
          startX.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (startX.current === null) return;
          const distance = event.changedTouches[0].clientX - startX.current;
          if (Math.abs(distance) > 40) move(distance > 0 ? -1 : 1);
          startX.current = null;
        }}
      >
        {services.map((service, index) => {
          const offset = getOffset(index);
          const distance = Math.abs(offset);
          const side = Math.sign(offset);
          const x = side * ([0, 97, 172][distance] ?? 230);
          const scale = [1, 0.9, 0.76][distance] ?? 0.6;
          const templateImage = serviceTemplateImages[service.slug];
          const image = templateImage || getImage(projects, service.name);

          return (
            <button
              key={service.slug}
              type="button"
              className={`card ${offset === 0 ? 'is-active' : ''}`}
              onClick={() => select(index)}
              aria-label={service.name}
              aria-current={offset === 0}
              tabIndex={distance > 2 ? -1 : 0}
              style={{
                transform: `translateX(calc(-50% + ${x}%)) translateY(0) scale(${scale}) rotateY(${-side * Math.min(distance, 2) * 14}deg)`,
                zIndex: 10 - distance,
                opacity: distance > 2 ? 0 : 1,
                pointerEvents: distance > 2 ? 'none' : 'auto',
              }}
            >
              <span
                className={`card-image ${templateImage ? 'card-image--template' : ''}`}
                aria-hidden="true"
                style={image ? { backgroundImage: `url("${image}")` } : undefined}
              >
                <span className="card-title">{service.name}</span>
              </span>
              <span className="card-description">{service.description}</span>
            </button>
          );
        })}
        <button
          type="button"
          className={`carousel-arrow carousel-arrow--left ${isPointerMoving || isArrowHovered ? 'is-visible' : ''}`}
          onClick={() => handleArrowClick(-1)}
          onPointerEnter={() => setIsArrowHovered(true)}
          onPointerLeave={() => setIsArrowHovered(false)}
          aria-label="Previous service"
        >
          <span aria-hidden="true">‹</span>
        </button>
        <button
          type="button"
          className={`carousel-arrow carousel-arrow--right ${isPointerMoving || isArrowHovered ? 'is-visible' : ''}`}
          onClick={() => handleArrowClick(1)}
          onPointerEnter={() => setIsArrowHovered(true)}
          onPointerLeave={() => setIsArrowHovered(false)}
          aria-label="Next service"
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <style jsx>{`
        .carousel {
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }
        .carousel-heading {
          position: relative;
          z-index: 1;
          width: min(700px, calc(100% - 2rem));
          margin: 0 auto 1.5rem;
          text-align: center;
        }
        .carousel-heading .eyebrow {
          margin-bottom: 0.5rem;
          color: #d4c5b0;
          font-size: 0.82rem;
          text-shadow: 0 2px 8px rgba(0, 0, 0, 0.72), 0 0 14px rgba(212, 197, 176, 0.18);
        }
        .carousel-heading h2 {
          color: #fff;
          font-size: clamp(2rem, 3.5vw, 3rem);
          line-height: 1.08;
          text-shadow: 0 3px 14px rgba(0, 0, 0, 0.78), 0 0 24px rgba(212, 197, 176, 0.16);
        }
        .backdrop {
          position: absolute;
          inset: -30px;
          z-index: -1;
          overflow: hidden;
          opacity: var(--scroll-reveal-opacity, 1);
          transform: translate3d(0, var(--scroll-parallax-offset, 0px), 0) scale(var(--scroll-pop-scale, 1.04));
          will-change: opacity, transform;
        }
        .backdrop-layer {
          position: absolute;
          inset: 0;
          background-size: cover;
          background-position: center calc(50% + var(--scroll-parallax-offset, 0px));
          background-repeat: no-repeat;
          filter: blur(calc(14px + var(--page-scroll-blur, 0px))) brightness(0.28) saturate(0.82);
        }
        .backdrop-layer--incoming {
          animation: serviceBackdropEnter 0.75s ease both;
        }
        .backdrop-layer--outgoing {
          animation: serviceBackdropExit 0.75s ease both;
        }
        @keyframes serviceBackdropEnter {
          from {
            filter: blur(28px) brightness(0.22) saturate(0.65);
            opacity: 0;
          }
          to {
            filter: blur(14px) brightness(0.28) saturate(0.82);
            opacity: 1;
          }
        }
        @keyframes serviceBackdropExit {
          from {
            filter: blur(14px) brightness(0.28) saturate(0.82);
            opacity: 1;
          }
          to {
            filter: blur(28px) brightness(0.22) saturate(0.65);
            opacity: 0;
          }
        }
        .stage {
          position: relative;
          width: 100%;
          height: clamp(320px, 39.5vw, 380px);
          perspective: 1200px;
        }
        .carousel-arrow {
          position: absolute;
          top: 50%;
          z-index: 20;
          display: grid;
          width: 54px;
          height: 54px;
          place-items: center;
          padding: 0;
          border: 1px solid rgba(234, 223, 206, 0.22);
          border-radius: 12px;
          background: rgba(245, 237, 223, 0.075);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 8px 24px rgba(0, 0, 0, 0.2);
          color: #f0e5d1;
          font: inherit;
          font-size: 2rem;
          font-weight: 300;
          line-height: 1;
          opacity: 0;
          pointer-events: none;
          backdrop-filter: blur(14px) saturate(135%);
          -webkit-backdrop-filter: blur(14px) saturate(135%);
          transform: translateY(-50%) scale(0.9);
          transition:
            opacity 180ms ease,
            transform 220ms cubic-bezier(0.2, 0.75, 0.25, 1),
            border-color 180ms ease,
            background-color 180ms ease,
            color 180ms ease;
          cursor: pointer;
        }
        .carousel-arrow--left {
          left: clamp(12px, 3vw, 36px);
        }
        .carousel-arrow--right {
          right: clamp(12px, 3vw, 36px);
        }
        .carousel-arrow.is-visible,
        .carousel-arrow:focus-visible {
          opacity: 1;
          pointer-events: auto;
          transform: translateY(-50%) scale(1);
        }
        .carousel-arrow:hover {
          border-color: rgba(217, 178, 111, 0.58);
          background: rgba(234, 223, 206, 0.16);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 10px 28px rgba(0, 0, 0, 0.24), 0 0 18px rgba(193, 138, 82, 0.12);
          color: #f0d7a2;
        }
        .carousel-arrow:focus-visible {
          outline: 2px solid #f0d7a2;
          outline-offset: 4px;
        }
        .card {
          position: absolute;
          top: 0;
          left: 50%;
          width: 233px;
          max-width: calc(100vw - 2rem);
          height: 100%;
          padding: 0;
          appearance: none;
          display: flex;
          flex-direction: column;
          align-items: stretch;
          justify-content: flex-start;
          border: 1px solid rgba(212, 197, 176, 0.25);
          overflow: hidden;
          background-color: transparent;
          box-shadow: 0 24px 40px rgba(0, 0, 0, 0.35);
          color: #fff;
          font: inherit;
          cursor: pointer;
          transition: transform 0.7s ease, opacity 0.7s ease;
        }
        .card.is-active {
          animation: serviceCardPop 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes serviceCardPop {
          from {
            filter: blur(4px);
            opacity: 0;
            translate: 0 34px;
          }
          to {
            filter: blur(0);
            opacity: 1;
            translate: 0 0;
          }
        }
        .card-image {
          position: relative;
          display: flex;
          flex: 1 1 auto;
          min-height: 0;
          width: 100%;
          align-items: flex-start;
          padding: 1rem 0.9rem;
          background-color: #27231f;
          background-position: center;
          background-repeat: no-repeat;
          background-size: contain;
          isolation: isolate;
        }
        .card-image--template {
          background-size: 200% 200%;
          background-position: center top;
        }
        .card-image::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          background: linear-gradient(180deg, rgba(0, 0, 0, 0.55), transparent 76%);
          pointer-events: none;
        }
        .card-title {
          position: relative;
          z-index: 1;
          color: #fff;
          font-size: clamp(1.05rem, 2vw, 1.45rem);
          font-weight: 700;
          line-height: 1.15;
          text-align: left;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.75);
        }
        .card.is-active .card-title,
        .card.is-active .card-description {
          animation: serviceCardTextPop 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .card.is-active .card-description {
          animation-delay: 0.12s;
        }
        @keyframes serviceCardTextPop {
          from {
            opacity: 0;
            translate: 0 16px;
          }
          to {
            opacity: 1;
            translate: 0 0;
          }
        }
        .card-description {
          display: block;
          flex: 0 0 auto;
          width: 100%;
          padding: 0.75rem 1rem;
          border-top: 1px solid rgba(212, 197, 176, 0.28);
          background: rgba(15, 16, 19, 0.56);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.88);
          font-size: 0.78rem;
          line-height: 1.55;
          text-align: left;
          overflow-wrap: anywhere;
        }
        @media (max-width: 640px) {
          .stage {
            height: clamp(320px, 100vw, 380px);
          }
          .card {
            width: min(58vw, 220px);
          }
          .carousel-arrow {
            width: 46px;
            height: 46px;
            border-radius: 10px;
          }
        }
        @media (hover: none) {
          .carousel-arrow {
            opacity: 0.88;
            pointer-events: auto;
            transform: translateY(-50%) scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .card,
          .card-title,
          .card-description,
          .backdrop-layer,
          .carousel-arrow {
            transition: none;
            animation: none;
          }
          .backdrop {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}

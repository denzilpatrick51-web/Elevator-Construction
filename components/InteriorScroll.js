import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { serviceCatalog } from '../lib/services';
import styles from '../styles/interiorScroll.module.css';

const steps = ['Consultation', 'Concept and 3D', 'Execution', 'Handover'];
const serviceArtwork = {
  plan: '/service-templates/plan.jpg',
  '3d-modelling': '/service-templates/3d-modelling.jpg',
  interior: '/service-templates/interior.jpg',
  landscaping: '/service-templates/landscaping.jpg',
  'art-interior-decor': '/service-templates/art-interior-decor.jpg',
  renovation: '/service-templates/renovation.jpg',
};

const clamp = (value) => Math.min(1, Math.max(0, value));
const span = (progress, start, end) => {
  const amount = clamp((progress - start) / (end - start));
  return amount * amount * (3 - 2 * amount);
};
const lerp = (from, to, amount) => from + (to - from) * amount;

function getDisplayServiceName(name) {
  if (name === '3d modelling') return '3D Modelling';
  if (name === 'Art and interior decor') return 'Art and Interior Decor';
  return name;
}

export default function InteriorScroll() {
  const root = useRef(null);

  useEffect(() => {
    const element = root.current;
    if (!element) return undefined;

    const query = (name) => element.querySelector(`[data-el="${name}"]`);
    const [
      stage, floor, sofa, hoist, decor, title, track, plan, road, dash, top, copy,
    ] = [
      'stage', 'floor', 'sofa', 'hoist', 'decor', 'title', 'track',
      'plan', 'road', 'dash', 'top', 'copy',
    ].map(query);

    if ([stage, floor, sofa, hoist, decor, title, track, plan, road, dash, top, copy].some((item) => !item)) {
      return undefined;
    }

    const items = copy.querySelectorAll('li');
    let frame = 0;

    const draw = () => {
      frame = 0;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches
        || window.matchMedia('(max-width: 700px)').matches) return;

      const width = stage.clientWidth;
      const height = stage.clientHeight;
      const bounds = element.getBoundingClientRect();
      const progress = clamp(-bounds.top / Math.max(1, element.offsetHeight - height));

      const sofaWidth = Math.min(width * 0.46, 460);
      const sofaHeight = sofaWidth * 0.45;
      const lift = span(progress, 0.02, 0.08);
      const carry = span(progress, 0.08, 0.15);
      const drop = span(progress, 0.15, 0.21);
      const rise = span(progress, 0.22, 0.31);
      const floorY = lerp(height * 0.86, height * 0.34, rise);
      const x = lerp(width * 0.74 - sofaWidth / 2, width * 0.38 - sofaWidth / 2, carry);
      const above = lerp(lerp(height * 0.14, height * 0.34, lift), 0, drop);
      const y = floorY - sofaHeight - above;

      sofa.style.width = `${sofaWidth}px`;
      sofa.style.transform = `translate(${x}px, ${y}px)`;
      floor.style.transform = `translateY(${floorY}px)`;
      decor.style.transform = `translate(${width * 0.74 - sofaWidth * 0.3}px, ${floorY - height * 0.14}px)`;
      decor.style.width = `${sofaWidth * 0.6}px`;
      decor.style.height = `${height * 0.14}px`;
      decor.style.opacity = 1 - rise;

      const gone = span(progress, 0.21, 0.26);
      hoist.style.width = `${sofaWidth}px`;
      hoist.style.height = `${Math.max(0, y + sofaHeight * 0.2)}px`;
      hoist.style.transform = `translate(${x}px, ${-gone * height}px)`;

      const slide = span(progress, 0.3, 0.66);
      title.style.top = `${floorY}px`;
      title.style.opacity = rise;
      title.style.transform = `translate(${lerp(width * 0.8, width - title.offsetWidth, slide)}px, -86%)`;
      track.style.opacity = rise;
      track.style.visibility = rise > 0.01 ? 'visible' : 'hidden';
      track.style.transform = `translate(${-slide * Math.max(0, track.scrollWidth - width)}px, ${floorY}px)`;

      const turn = span(progress, 0.67, 0.74);
      plan.style.opacity = turn;
      plan.style.visibility = turn > 0.01 ? 'visible' : 'hidden';

      const narrow = width < 700;
      const routeX = width * (narrow ? 0.78 : 0.5);
      const routeY = height * 0.3;
      const radius = Math.min(width, height) * 0.22;
      const path = `M ${-width * 0.2} ${routeY} H ${routeX - radius} Q ${routeX} ${routeY} ${routeX} ${routeY + radius} V ${height * 1.4}`;
      plan.querySelector('svg').setAttribute('viewBox', `0 0 ${width} ${height}`);
      road.setAttribute('d', path);
      dash.setAttribute('d', path);
      const roadWidth = Math.min(width * 0.24, 150);
      road.style.strokeWidth = lerp(height * 2, roadWidth, turn);

      const travel = span(progress, 0.72, 0.9);
      const pathLength = road.getTotalLength();
      const end = width * 0.2 + (routeX - radius) + radius * 1.6 + height * 0.3;
      const position = lerp(width * 0.2 + width * 0.3, Math.min(end, pathLength), travel);
      const point = road.getPointAtLength(position);
      const next = road.getPointAtLength(Math.min(pathLength, position + 24));
      const previous = road.getPointAtLength(Math.max(0, position - 24));
      const angle = Math.atan2(next.y - previous.y, next.x - previous.x) * (180 / Math.PI);
      top.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle}) scale(${roadWidth / 150})`);

      const show = span(progress, 0.82, 0.88);
      copy.style.opacity = show;
      copy.style.width = `${narrow ? width * 0.58 : routeX - roadWidth / 2 - 48}px`;
      items.forEach((item, index) => {
        const delay = Math.min(index * 0.018, 0.08);
        const amount = span(progress, 0.84 + delay, 0.92 + delay);
        item.style.opacity = amount;
        item.style.transform = `translateY(${(1 - amount) * 24}px)`;
      });
    };

    const queueDraw = () => {
      if (!frame) frame = window.requestAnimationFrame(draw);
    };

    draw();
    window.addEventListener('scroll', queueDraw, { passive: true });
    window.addEventListener('resize', queueDraw);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queueDraw);
      window.removeEventListener('resize', queueDraw);
    };
  }, []);

  return (
    <div ref={root} className={styles.scroll} role="region" aria-label="Explore our services">
      <div className={styles.stage} data-el="stage">
        <div className={styles.title} data-el="title" aria-hidden="true">OUR SERVICES</div>

        <svg className={styles.hoist} data-el="hoist" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M50 0 V65 M12 100 L50 65 L88 100" fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>

        <div className={styles.decor} data-el="decor" aria-hidden="true" />
        <div className={styles.floor} data-el="floor" />

        <svg className={styles.sofa} data-el="sofa" viewBox="0 0 200 90" aria-hidden="true">
          <g className={styles.fabric}>
            <rect x="22" y="6" width="156" height="50" rx="14" />
            <rect x="4" y="30" width="32" height="48" rx="12" />
            <rect x="164" y="30" width="32" height="48" rx="12" />
            <rect x="34" y="48" width="65" height="28" rx="6" />
            <rect x="101" y="48" width="65" height="28" rx="6" />
          </g>
          <path className={styles.legs} d="M20 78 L16 90 M180 78 L184 90" />
        </svg>

        <div className={styles.track} data-el="track">
          <div className={styles.intro}>
            <p className={styles.introKicker}>One studio · Six disciplines</p>
            <h2>Everything your space needs.<span>Under one studio.</span></h2>
          </div>
            {serviceCatalog.map((service, index) => {
              const image = serviceArtwork[service.slug];
            const displayName = getDisplayServiceName(service.name);

            return (
              <article
                key={service.slug}
                id={`story-${service.slug}`}
                className={styles.item}
                aria-labelledby={`scroll-service-${service.slug}`}
              >
                <span className={styles.itemIndex}>{String(index + 1).padStart(2, '0')} / 06</span>
                <figure
                  className={styles.itemImage}
                  role="img"
                  aria-label={`${displayName} service`}
                  style={{ '--service-image': `url("${image}")` }}
                />
                <h3 id={`scroll-service-${service.slug}`}>
                  <Link href={`/services/${service.slug}`}>{displayName}</Link>
                </h3>
                <p>{service.description}</p>
                <Link className={styles.itemLink} href={`/services/${service.slug}`}>
                  Explore service <span aria-hidden="true">↗</span>
                </Link>
              </article>
            );
          })}
        </div>

        <div className={styles.plan} data-el="plan">
          <svg aria-hidden="true">
            <path className={styles.road} data-el="road" />
            <path className={styles.dash} data-el="dash" />
            <g data-el="top">
              <g className={styles.fabric}>
                <rect x="-110" y="-52" width="220" height="104" rx="18" />
                <rect x="-92" y="-22" width="90" height="62" rx="8" />
                <rect x="2" y="-22" width="90" height="62" rx="8" />
              </g>
            </g>
          </svg>
          <div className={styles.copy} data-el="copy">
            <h2>Detail at every stage</h2>
            <ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { portfolioCategories } from '../lib/portfolio';
import initPortfolioScroll from '../lib/portfolio-scroll';

const disciplines = ['Architecture', 'Interior Design', 'Space Planning', 'Concept Design'];
const portfolioMapCategories = portfolioCategories.filter((category) => category !== 'Concepts');

export default function KrithikaPortfolio() {
  const rootRef = useRef(null);
  const [filter, setFilter] = useState('All');
  const [projectCounts, setProjectCounts] = useState({});
  const [countsLoading, setCountsLoading] = useState(true);
  const [countsError, setCountsError] = useState('');

  useEffect(() => initPortfolioScroll(rootRef.current), []);

  useEffect(() => {
    let active = true;

    const loadProjectCounts = async () => {
      try {
        const response = await fetch('/api/portfolio-projects');
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Unable to load project counts.');
        if (!Array.isArray(result.projects)) throw new Error('The project list could not be loaded.');

        const counts = {};
        result.projects.forEach((project) => {
          counts[project.category] = (counts[project.category] || 0) + 1;
        });

        if (active) {
          setProjectCounts(counts);
          setCountsError('');
        }
      } catch (error) {
        if (active) setCountsError(error.message || 'Unable to load project counts.');
      } finally {
        if (active) setCountsLoading(false);
      }
    };

    loadProjectCounts();
    const refreshTimer = window.setInterval(loadProjectCounts, 30000);
    window.addEventListener('focus', loadProjectCounts);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener('focus', loadProjectCounts);
    };
  }, []);

  return (
    <div className="krithika-portfolio" ref={rootRef}>
      <div className="pf-progress" aria-hidden="true" />

      <section className="pf-panel pf-cover" aria-labelledby="portfolio-title">
        <h1 id="portfolio-title" className="pf-sr">Portfolio</h1>
        <div className="pf-cover2 pf-art">
          <img
            src="/portfolio-cover-bg.jpg"
            alt="Portfolio. Selected work 2026. Spaces shaped with intention. Interiors, commercial, renovation, architecture, landscape."
          />
          <img className="pf-word" src="/portfolio-word.png" alt="" aria-hidden="true" />
          <a href="#portfolio-map" aria-label="Explore projects" />
        </div>
      </section>

      <section
        className="pf-panel pf-bg pf-about"
        style={{ '--bg': 'url(/bg-about.jpg)' }}
        aria-labelledby="about-title"
      >
        <div className="pf-about-copy">
          <h2 id="about-title" data-reveal>AR.<br />KRITHIKA</h2>
          <p className="pf-script" data-reveal>Architect &amp; Interior Designer</p>
          <p data-reveal>
            I am an Architect and Interior Designer passionate about transforming spaces into
            experiences. I believe every space has a story waiting to be brought to life through
            thoughtful design, creativity, and attention to detail.
          </p>
          <p data-reveal>
            My approach blends functionality with aesthetics, turning even the most challenging
            ideas into meaningful realities. I love exploring unconventional concepts, pushing
            creative boundaries, and taking on designs that seem impossible.
          </p>
          <p data-reveal>
            For me, no vision is too ambitious, and no space is without potential. I don’t just
            design spaces; <strong>I bring imagination to life.</strong>
          </p>
        </div>
        <figure className="pf-portrait" data-reveal>
          <span className="pf-dot" data-speed="0.18" aria-hidden="true" />
          <img src="/krithika.jpg" alt="Ar. Krithika" />
        </figure>
      </section>

      <section
        className="pf-panel pf-bg pf-professional"
        style={{ '--bg': 'url(/bg-professional.jpg)' }}
        aria-labelledby="professional-title"
      >
        <span className="pf-dot" data-speed="0.25" aria-hidden="true" />
        <h2 id="professional-title" data-reveal>KNOW ME PROFESSIONALLY</h2>
        <div className="pf-columns">
          <div data-reveal>
            <h3>Design practice</h3>
            <ul>{disciplines.map((discipline) => <li key={discipline}>{discipline}</li>)}</ul>
          </div>
        </div>
      </section>

      <section
        id="portfolio-map"
        className="pf-panel pf-bg pf-map"
        style={{ '--bg': 'url(/bg-map.jpg)' }}
        aria-labelledby="map-title"
      >
        <span className="pf-dot" data-speed="0.2" aria-hidden="true" />
        <h2 id="map-title" data-reveal>PORTFOLIO MAP</h2>
        <p className="pf-filter-label">Explore by discipline</p>
        <div className="pf-filters" role="group" aria-label="Filter projects by category">
          {['All', ...portfolioMapCategories].map((category) => (
            <button
              type="button"
              key={category}
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
            >
              {category}
            </button>
          ))}
        </div>
        <div className="pf-tiles">
          {portfolioMapCategories.map((category, index) => (
            <button
              type="button"
              className="pf-tile"
              key={category}
              aria-pressed={filter === category}
              onClick={() => setFilter(category)}
              data-reveal
              style={{ '--i': index }}
              aria-label={countsError
                ? `${category} project count unavailable`
                : countsLoading
                  ? `${category} project count loading`
                  : `${projectCounts[category] || 0} ${category} projects`}
            >
              <b>{countsError ? '—' : countsLoading ? '…' : projectCounts[category] || 0}</b>
              <span>{category}</span>
            </button>
          ))}
        </div>
        {countsError && <p className="pf-count-error" role="alert">{countsError}</p>}
        <p className="pf-gallery-intro">Browse the full project gallery and explore each space in detail.</p>
        <Link
          className="pf-our-projects-link"
          href={{
            pathname: '/our-projects',
            query: filter === 'All' ? {} : { category: filter },
          }}
        >
          Our Projects <span aria-hidden="true">↗</span>
        </Link>
      </section>

      <section
        className="pf-panel pf-bg pf-contact"
        style={{ '--bg': 'url(/bg-contact.jpg)' }}
        aria-labelledby="contact-title"
      >
        <h2 id="contact-title" data-reveal>LET’S BUILD<br />THE IMPOSSIBLE</h2>
        <p className="pf-script" data-reveal>Ar. Krithika</p>
        <a href="/contact" data-reveal>Start a project <span aria-hidden="true">↗</span></a>
      </section>
    </div>
  );
}

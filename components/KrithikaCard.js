import Image from 'next/image';

export default function KrithikaCard() {
  return (
    <article className="kr-card" aria-label="Ar. Krithika, Architect and Interior Designer">
      <div className="kr-photo" style={{ position: 'relative' }}>
        <Image
          src="/krithika.jpg"
          alt="Ar. Krithika smiling in front of a black and white line-art mural"
          fill
          sizes="(max-width: 640px) 100vw, 220px"
          loading="lazy"
        />
      </div>

      <div className="kr-body">
        <p className="kr-role">Architect and Interior Designer</p>
        <h3 className="kr-name">Ar. Krithika</h3>
        <p className="kr-bio">
          Crafting timeless spaces through visionary thinking, refined aesthetics, and purposeful design.
          Transforming unconventional ideas into extraordinary realities, where creativity knows no boundaries.
        </p>

        <ul className="kr-tags">
          <li>Architecture</li>
          <li>Interior Design</li>
          <li>Space Planning</li>
          <li>Concept Design</li>
        </ul>

        <div className="kr-actions">
          <a className="kr-btn kr-btn-primary" href="/portfolio">View portfolio</a>
          <a className="kr-btn kr-btn-ghost" href="#contact">Start a project</a>
        </div>
      </div>
    </article>
  );
}

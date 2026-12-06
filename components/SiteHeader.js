import Image from 'next/image';
import Link from 'next/link';

export default function SiteHeader() {
  return (
    <header className="site-header site-header--luxury">
      <div className="container header-grid">
        <div className="header-brand">
          <Link href="/" className="header-brand__link" aria-label="Elevate Design Studio home">
            <span className="header-brand__mark">
              <Image
                src="/elevate-header-monogram.png"
                alt=""
                className="header-brand__logo"
                width={768}
                height={768}
                sizes="35px"
                priority
              />
            </span>
            <span className="header-brand__wordmark">
              <span className="header-brand__name">ELEVATE</span>
              <span className="header-brand__tagline">DESIGN STUDIO</span>
            </span>
          </Link>
        </div>
        <nav className="nav-links" aria-label="Main navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/portfolio">Portfolio</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </div>
    </header>
  );
}
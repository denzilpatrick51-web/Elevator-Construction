import Head from 'next/head';
import KrithikaPortfolio from '../components/KrithikaPortfolio';
import SiteHeader from '../components/SiteHeader';

export default function Portfolio() {
  return (
    <div className="page-shell">
      <Head>
        <title>Ar. Krithika | Portfolio | Elevate Design Studio</title>
        <meta
          name="description"
          content="Explore the architecture and interior design portfolio of Ar. Krithika at Elevate Design Studio."
        />
      </Head>
      <SiteHeader />
      <main className="portfolio-page">
        <KrithikaPortfolio />
      </main>
      <footer className="site-footer pf-site-footer">
        <div className="container"><p>Elevate Design Studio © 2026</p></div>
      </footer>
    </div>
  );
}

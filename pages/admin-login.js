import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';
import SiteHeader from '../components/SiteHeader';

export default function AdminLogin() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: formData.get('username'),
          password: formData.get('password'),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to sign in with those credentials.');

      let destination = '/admin';
      if (typeof router.query.next === 'string' && router.query.next.startsWith('/')) {
        const requested = new URL(router.query.next, window.location.origin);
        if (requested.origin === window.location.origin) {
          destination = `${requested.pathname}${requested.search}${requested.hash}`;
        }
      }
      await router.replace(destination);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <Head>
        <title>Administrator Login | Elevate Design Studio</title>
        <meta name="description" content="Administrator sign-in for Elevate Design Studio." />
      </Head>
      <SiteHeader />
      <main>
        <section className="section login-section">
          <div className="container login-container">
            <div className="contact-panel login-panel">
              <p className="eyebrow">Team Access</p>
              <h1>Administrator login</h1>
              <p className="section-copy">Sign in to access the private site dashboard.</p>
              <form className="admin-form" onSubmit={handleSubmit}>
                <div className="admin-form-group">
                  <label htmlFor="username">Username</label>
                  <input className="admin-form-input" id="username" name="username" autoComplete="username" required />
                </div>
                <div className="admin-form-group">
                  <label htmlFor="password">Password</label>
                  <input className="admin-form-input" id="password" name="password" type="password" autoComplete="current-password" required />
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="button primary" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Signing in…' : 'Sign in'}
                </button>
              </form>
              <Link className="login-home-link" href="/">Return to the website</Link>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer"><div className="container"><p>Elevate Design Studio © 2026</p></div></footer>
    </div>
  );
}

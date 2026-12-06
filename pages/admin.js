import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import ProjectFormModal from '../components/ProjectFormModal';
import { portfolioCategories } from '../lib/portfolio';
import { serviceCatalog } from '../lib/services';

export default function Admin() {
  const router = useRouter();
  const [projects, setProjects] = useState([]);
  const [portfolioProjects, setPortfolioProjects] = useState([]);
  const [contactSubmissions, setContactSubmissions] = useState([]);
  const [contactBusyId, setContactBusyId] = useState('');
  const [isContactLoading, setIsContactLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [activeForm, setActiveForm] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetch('/api/projects'), fetch('/api/portfolio-projects'), fetch('/api/admin/contact-submissions')])
      .then(async ([serviceResponse, portfolioResponse, contactResponse]) => {
        const [serviceResult, portfolioResult, contactResult] = await Promise.all([serviceResponse.json(), portfolioResponse.json(), contactResponse.json()]);
        if (!serviceResponse.ok) throw new Error(serviceResult.error || 'Unable to load service projects.');
        if (!portfolioResponse.ok) throw new Error(portfolioResult.error || 'Unable to load portfolio projects.');
        if (!contactResponse.ok) throw new Error(contactResult.error || 'Unable to load contact enquiries.');
        if (active) {
          setProjects(serviceResult.projects || []);
          setPortfolioProjects(portfolioResult.projects || []);
          setContactSubmissions(contactResult.submissions || []);
        }
      })
      .catch((loadError) => { if (active) setError(loadError.message); })
      .finally(() => {
        if (active) {
          setIsLoading(false);
          setIsContactLoading(false);
        }
      });
    return () => { active = false; };
  }, []);

  const refreshProjects = async () => {
    const [serviceResponse, portfolioResponse] = await Promise.all([fetch('/api/projects'), fetch('/api/portfolio-projects')]);
    const [serviceResult, portfolioResult] = await Promise.all([serviceResponse.json(), portfolioResponse.json()]);
    if (!serviceResponse.ok) throw new Error(serviceResult.error || 'Unable to refresh service projects.');
    if (!portfolioResponse.ok) throw new Error(portfolioResult.error || 'Unable to refresh portfolio projects.');
    setProjects(serviceResult.projects || []);
    setPortfolioProjects(portfolioResult.projects || []);
  };

  const handleSaved = async (message, warning) => {
    setNotice(warning || message);
    setError('');
    try {
      await refreshProjects();
    } catch (refreshError) {
      setError(refreshError.message);
    }
  };

  const deleteContactSubmission = async (submission) => {
    if (!window.confirm(`Delete the contact enquiry from ${submission.name}?`)) return;
    setContactBusyId(submission.id);
    setError('');
    try {
      const response = await fetch('/api/admin/contact-submissions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: submission.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete the contact enquiry.');
      setContactSubmissions((current) => current.filter((item) => item.id !== submission.id));
      setNotice('Contact enquiry deleted.');
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setContactBusyId('');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    setError('');
    try {
      const response = await fetch(deleteTarget.isPortfolio ? '/api/portfolio-projects' : '/api/projects', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deleteTarget.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to delete the project.');
      setNotice(result.cleanupWarning || 'Project deleted successfully.');
      setDeleteTarget(null);
      await refreshProjects();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const signOut = async () => {
    await fetch('/api/admin-logout', { method: 'POST' });
    await router.replace('/admin-login');
  };

  return (
    <>
      <Head>
        <title>Admin Dashboard | Elevate Design Studio</title>
        <meta name="description" content="Admin dashboard for Elevate Design Studio to review projects and manage content." />
        <meta name="theme-color" content="#e4e4e4" />
        <link rel="icon" href="/elevate-logo.png" />
      </Head>

      <div className="ad-shell">
        <div className="ad-frame">
          <aside className="ad-sidebar">
            <Link href="/" className="ad-brand">
              <span className="ad-brand-mark" aria-hidden="true">E</span>
              <span>Elevate</span>
            </Link>

            <nav className="ad-nav" aria-label="Dashboard sections">
              <a className="ad-nav-link is-active" href="#overview">Overview</a>
              <a className="ad-nav-link" href="#contact-enquiries">Contact enquiries</a>
              <a className="ad-nav-link" href="#portfolio-projects">Portfolio projects</a>
            </nav>

            <button type="button" className="ad-signout" onClick={signOut}>Sign out</button>
          </aside>

          <main className="ad-main">
            <header className="ad-topbar" id="overview">
              <div>
                <h1 className="ad-greeting">Welcome back, Admin</h1>
                <p className="ad-subtitle">Manage the work shown across Elevate.</p>
              </div>
              <div className="ad-topbar-actions">
                <Link href="/" className="ad-pill-light">View site</Link>
              </div>
            </header>

            {notice && <p className="ad-notice" role="status">{notice}</p>}
            {error && <p className="ad-error" role="alert">{error}</p>}

            <section className="ad-overview-row" aria-label="Dashboard overview">
              <article className="ad-card ad-card-dark ad-overview">
                <h2>Site overview</h2>
                <p className="ad-muted">Manage studio projects and incoming enquiries</p>
                <div className="ad-big-stats">
                  <div><strong>{portfolioProjects.length + projects.length}</strong><span>Managed<br />projects</span></div>
                  <span className="ad-divider" />
                  <div><strong>{contactSubmissions.length}</strong><span>Contact<br />enquiries</span></div>
                </div>
                <p className="ad-muted">Portfolio and service galleries are managed separately.</p>
              </article>

              <article className="ad-card ad-card-white ad-glass">
                <h2>Portfolio</h2>
                <div className="ad-summary">
                  <strong className="ad-summary-number">{portfolioProjects.length}</strong>
                  <span className="ad-muted">Portfolio projects</span>
                </div>
              </article>

              <article className="ad-card ad-card-white">
                <h2>By service</h2>
                <div className="ad-tiles">
                  <div className="ad-tile"><strong>{projects.length}</strong><span>Projects</span></div>
                  <div className="ad-tile is-gray"><strong>{serviceCatalog.length}</strong><span>Services</span></div>
                  <div className="ad-tile"><strong>{contactSubmissions.length}</strong><span>Enquiries</span></div>
                </div>
              </article>
            </section>

            <section className="ad-section" id="contact-enquiries">
              <div className="ad-section-head">
                <div>
                  <p className="ad-muted">Website contact form</p>
                  <h2>Contact enquiries</h2>
                </div>
              </div>
              {isContactLoading ? <p className="ad-muted">Loading contact enquiries…</p> : contactSubmissions.length === 0 ? (
                <p className="ad-muted">No contact enquiries yet.</p>
              ) : (
                <div className="ad-craft-grid">
                  {contactSubmissions.map((submission) => (
                    <article className="ad-card ad-card-white ad-contact-card" key={submission.id}>
                      <div className="ad-craft-meta">
                        <div>
                          <strong>{submission.name}</strong>
                          <p className="ad-muted">Received {new Date(submission.createdAt).toLocaleString()}</p>
                        </div>
                        <button className="ad-btn ad-btn-danger" type="button" disabled={contactBusyId === submission.id} onClick={() => deleteContactSubmission(submission)}>Delete</button>
                      </div>
                      <p className="ad-submitter">
                        <a href={`mailto:${submission.email}`}>{submission.email}</a>
                        {' · '}
                        <a href={`tel:${submission.phone}`}>{submission.phone}</a>
                      </p>
                      <p className="ad-muted">Preferred contact: {submission.sendChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}</p>
                      <p className="ad-contact-message">{submission.message}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="ad-section" id="portfolio-projects">
              <div className="ad-section-head">
                <div>
                  <p className="ad-muted">Editorial showcase</p>
                  <h2>Portfolio management</h2>
                </div>
              </div>
              <div className="ad-manager-grid">
                {[{ name: 'All Portfolio Projects', category: '' }, ...portfolioCategories.map((category) => ({ name: category, category }))].map((section) => {
                  const sectionProjects = section.category
                    ? portfolioProjects.filter((project) => project.category === section.category)
                    : portfolioProjects;
                  return (
                    <article className="ad-card ad-card-white ad-manager-card" key={section.name}>
                      <div className="ad-manager-head">
                        <div>
                          <h3>{section.name}</h3>
                          <p className="ad-muted">{sectionProjects.length} {sectionProjects.length === 1 ? 'Project' : 'Projects'}</p>
                        </div>
                        <button className="ad-btn ad-btn-dark ad-btn-pill" type="button" onClick={() => { setNotice(''); setActiveForm({ portfolio: true, portfolioCategory: section.category, project: null }); }}>+ Add Project</button>
                      </div>
                      {isLoading ? <p className="ad-muted">Loading projects…</p> : sectionProjects.length === 0 ? (
                        <p className="ad-muted">No {section.category ? section.category.toLowerCase() : 'portfolio'} projects yet.</p>
                      ) : (
                        <ul className="ad-project-list">
                          {sectionProjects.map((project) => (
                            <li key={project.id}>
                              <div className="ad-project-summary">
                                {project.images[0] && <img src={project.images[0]} alt="" />}
                                <div><strong>{project.title}</strong><span>{project.category} · {project.location || project.shortDescription}</span></div>
                              </div>
                              <div className="ad-project-actions">
                                <button type="button" className="ad-btn ad-btn-outline" onClick={() => { setNotice(''); setActiveForm({ portfolio: true, portfolioCategory: project.category, project }); }}>Edit</button>
                                <button type="button" className="ad-btn ad-btn-danger" onClick={() => setDeleteTarget({ ...project, isPortfolio: true })}>Delete</button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

          </main>
        </div>
      </div>
      {activeForm && <ProjectFormModal service={activeForm.service} project={activeForm.project} portfolio={activeForm.portfolio} portfolioCategory={activeForm.portfolioCategory} onClose={() => setActiveForm(null)} onSaved={handleSaved} />}
      {deleteTarget && (
        <div className="project-modal-backdrop">
          <section className="delete-project-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-project-title">
            <p className="eyebrow">Confirm deletion</p>
            <h2 id="delete-project-title">Delete Project?</h2>
            <p>Are you sure you want to delete “{deleteTarget.title}”?</p>
            <p className="project-form-hint">This will remove the project from its published gallery and delete unused associated media.</p>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="project-form-actions">
              <button type="button" className="button secondary" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>Cancel</button>
              <button type="button" className="button danger" onClick={confirmDelete} disabled={isDeleting}>{isDeleting ? 'Deleting…' : 'Delete Project'}</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

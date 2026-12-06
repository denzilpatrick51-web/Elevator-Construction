import Head from 'next/head';
import { useState } from 'react';
import SiteHeader from '../components/SiteHeader';
import styles from '../styles/contact.module.css';

const studioEmail = 'elevatedesignstudio11@gmail.com';
const studioWhatsApp = '917639992021';
const studioPhones = [
  { display: '+91 76399 92021', link: 'tel:+917639992021' },
  { display: '+91 95971 32301', link: 'tel:+919597132301' },
];

function ContactIcon({ name }) {
  const iconPaths = {
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3.5 7 8.5 6 8.5-6" />
      </>
    ),
    phone: (
      <path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 11.2 19a19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.7a2 2 0 0 1-.6 1.8L7.7 9.5a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.8-.6l2.7.5a2 2 0 0 1 1.5 1.8Z" />
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name]}
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 15 15 5M6 5h9v9" />
    </svg>
  );
}

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);
  const [sendChannel, setSendChannel] = useState('whatsapp');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const details = `Hello Elevate Design Studio,\n\nName: ${name}\nEmail: ${email}\nPhone: ${phone}\n\nProject Details:\n${message}`;
    const destination = sendChannel === 'whatsapp'
      ? `https://wa.me/${studioWhatsApp}?text=${encodeURIComponent(details)}`
      : `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(studioEmail)}&su=${encodeURIComponent(`Project enquiry from ${name}`)}&body=${encodeURIComponent(details)}`;
    const deliveryWindow = window.open(destination, '_blank');
    if (deliveryWindow) deliveryWindow.opener = null;
    else window.location.assign(destination);

    setIsSubmitting(true);
    setFormError('');
    setSubmitted(true);

    try {
      const response = await fetch('/api/contact-submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, message, sendChannel }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save your enquiry. Please try again.');
      if (result.storageWarning) {
        setFormError(`Your message was opened, but the enquiry could not be saved: ${result.storageWarning}`);
      }
    } catch (error) {
      setFormError(`Your message was opened, but the enquiry could not be saved: ${error.message || 'Please try again.'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`page-shell ${styles.page}`}>
      <Head>
        <title>Contact | Elevate Design Studio</title>
        <meta name="description" content="Contact Elevate Design Studio about interior design, construction, renovation, and project collaborations." />
      </Head>
      <SiteHeader />
      <main className={styles.main}>
        <section className={styles.contactSection} aria-labelledby="contact-title">
          <span className={styles.lightSweep} aria-hidden="true" />
          <div className={styles.content}>
            <p className={styles.watermark} aria-hidden="true">CONTACT</p>
            <span className={`${styles.glowPoint} ${styles.glowPointOne}`} aria-hidden="true" />
            <span className={`${styles.glowPoint} ${styles.glowPointTwo}`} aria-hidden="true" />
            <span className={`${styles.glowPoint} ${styles.glowPointThree}`} aria-hidden="true" />

            <header className={styles.hero}>
              <span className={styles.eyebrow}>Contact</span>
              <h1 id="contact-title">Get in touch</h1>
              <p>
                Have a project in mind? Let&apos;s create something extraordinary together. Reach out
                to discuss your vision, ideas, and how we can bring them to life.
              </p>
            </header>

            <div className={styles.layout}>
              <div className={styles.cards} role="group" aria-label="Contact information">
                <article className={styles.card}>
                  <span className={styles.iconFrame}><ContactIcon name="mail" /></span>
                  <div className={styles.cardCopy}>
                    <p className={styles.cardLabel}>Email Us</p>
                    <a className={styles.cardValue} href={`mailto:${studioEmail}`}>{studioEmail}</a>
                  </div>
                  <a className={styles.cardArrow} href={`mailto:${studioEmail}`} aria-label="Email Elevate Design Studio">
                    <ArrowIcon />
                  </a>
                </article>

                <article className={styles.card}>
                  <span className={styles.iconFrame}><ContactIcon name="phone" /></span>
                  <div className={styles.cardCopy}>
                    <p className={styles.cardLabel}>Call Us</p>
                    {studioPhones.map((phone) => (
                      <a className={styles.cardValue} href={phone.link} key={phone.link}>{phone.display}</a>
                    ))}
                  </div>
                  <a className={styles.cardArrow} href={studioPhones[0].link} aria-label="Call Elevate Design Studio">
                    <ArrowIcon />
                  </a>
                </article>

                <article className={styles.card}>
                  <span className={styles.iconFrame}><ContactIcon name="location" /></span>
                  <div className={styles.cardCopy}>
                    <p className={styles.cardLabel}>Our Studio</p>
                    <p className={styles.cardValue}>
                      Location details shared when arranging an appointment.
                    </p>
                    <span className={styles.cardNote}>Meetings by appointment.</span>
                  </div>
                  <a className={styles.cardArrow} href="#contact-form" aria-label="Arrange a studio appointment">
                    <ArrowIcon />
                  </a>
                </article>
              </div>

              <form id="contact-form" className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.formHeading}>
                  <span className={styles.formEyebrow}>Start a conversation</span>
                  <h2>Tell us about your project</h2>
                  <p>Share a few details and we&apos;ll help you shape what comes next.</p>
                </div>

                <div className={styles.field} style={{ '--delay': '360ms' }}>
                  <label htmlFor="contact-name">Name</label>
                  <input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    placeholder="Your name"
                    required
                  />
                </div>
                <div className={styles.field} style={{ '--delay': '440ms' }}>
                  <label htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    required
                  />
                </div>
                <div className={styles.field} style={{ '--delay': '520ms' }}>
                  <label htmlFor="contact-phone">Phone</label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91"
                    required
                  />
                </div>
                <div className={styles.field} style={{ '--delay': '600ms' }}>
                  <label htmlFor="contact-message">Project Details</label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows="5"
                    placeholder="Tell us about your vision, space, and goals..."
                    required
                  />
                </div>

                <fieldset className={styles.channel}>
                  <legend>Send enquiry via</legend>
                  <div className={styles.channelOptions}>
                    <label className={sendChannel === 'whatsapp' ? styles.channelSelected : ''}>
                      <input
                        type="radio"
                        name="send-channel"
                        value="whatsapp"
                        checked={sendChannel === 'whatsapp'}
                        onChange={() => {
                          setSendChannel('whatsapp');
                          setSubmitted(false);
                          setFormError('');
                        }}
                      />
                      WhatsApp
                    </label>
                    <label className={sendChannel === 'email' ? styles.channelSelected : ''}>
                      <input
                        type="radio"
                        name="send-channel"
                        value="email"
                        checked={sendChannel === 'email'}
                        onChange={() => {
                          setSendChannel('email');
                          setSubmitted(false);
                          setFormError('');
                        }}
                      />
                      Email
                    </label>
                  </div>
                </fieldset>

                <button className={styles.submit} type="submit" disabled={isSubmitting}>
                  <span>{isSubmitting ? 'Saving enquiry…' : `Send via ${sendChannel === 'whatsapp' ? 'WhatsApp' : 'Email'}`}</span>
                  <ArrowIcon />
                </button>
                {formError && <p className={styles.error} role="alert">{formError}</p>}
                {submitted && (
                  <p className={styles.status} role="status">
                    {sendChannel === 'whatsapp'
                      ? 'WhatsApp is opening with your enquiry details.'
                      : 'Gmail is opening with your enquiry details.'}
                  </p>
                )}
              </form>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <div className="container"><p>Elevate Design Studio © 2026</p></div>
      </footer>
    </div>
  );
}

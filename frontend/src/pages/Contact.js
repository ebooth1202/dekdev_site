import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { SITE } from '../config/site';
import './Contact.css';
import { API_ENDPOINTS } from '../config/api';

const SNAPSHOT = 'Free workflow snapshot';
const TALK = 'Talk it through on a call';

const INTEREST_OPTIONS = [
  SNAPSHOT,
  TALK,
  'AI Literacy & Coaching',
  'AI Opportunity Assessment',
  'AI Implementation',
  'Ongoing support',
  'Not sure yet'
];

const EMPTY_FORM = {
  name: '',
  email: '',
  interest: '',
  subject: '',
  message: ''
};

// FastAPI validation errors arrive as a list of {msg} objects; plain errors as a string.
const readError = (result) => {
  const detail = result && (result.detail || result.message);
  if (Array.isArray(detail)) {
    return detail.map((d) => (d.msg || '').replace(/^Value error, /, '')).filter(Boolean).join(' ');
  }
  return typeof detail === 'string' ? detail : '';
};

const Contact = () => {
  const { search } = useLocation();
  // /contact?interest=snapshot or ?interest=talk (from the Services page) preset the form.
  const [formData, setFormData] = useState(() => {
    const preset = new URLSearchParams(search).get('interest');
    if (preset === 'snapshot') return { ...EMPTY_FORM, interest: SNAPSHOT, subject: 'Free workflow snapshot request' };
    if (preset === 'talk') return { ...EMPTY_FORM, interest: TALK, subject: 'Call request (talk it through)' };
    return EMPTY_FORM;
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message }
  // After a general message, offer the snapshot: { name, email, state: 'open' | 'sending' | 'sent' | 'error' }
  const [offer, setOffer] = useState(null);

  const isSnapshot = formData.interest === SNAPSHOT;
  const isTalk = formData.interest === TALK;

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch(API_ENDPOINTS.contact, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      let result = {};
      try {
        result = await response.json();
      } catch (parseError) {
        result = {};
      }

      if (response.ok) {
        setOffer(isSnapshot || isTalk ? null : { name: formData.name, email: formData.email, state: 'open' });
        setFormData(EMPTY_FORM);
        setStatus({
          type: 'success',
          message:
            result.message ||
            "Thanks for reaching out! I'll reply within 1–2 business days."
        });
      } else {
        setStatus({
          type: 'error',
          message: readError(result) || 'Something went wrong sending your message. Please try again.'
        });
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: `Network error. Please check your connection and try again, or email me at ${SITE.email}.`
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // One tap after a general message: tell Ethan to send this person the snapshot link.
  const requestSnapshot = async () => {
    if (!offer || offer.state === 'sending') return;
    setOffer({ ...offer, state: 'sending' });
    try {
      const response = await fetch(API_ENDPOINTS.contact, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: offer.name,
          email: offer.email,
          interest: SNAPSHOT,
          subject: 'Free workflow snapshot request (after their message)',
          message: 'Following up on my message just now: yes, please send me the Workflow Snapshot too.'
        })
      });
      setOffer({ ...offer, state: response.ok ? 'sent' : 'error' });
    } catch (error) {
      setOffer({ ...offer, state: 'error' });
    }
  };

  return (
    <div className="contact">
      <header className="page-header container">
        <p className="eyebrow">Contact</p>
        <h1>Let's talk about where AI fits in your business.</h1>
        <p>Tell me a bit about you or your business and I'll reply within 1–2 business days.</p>
      </header>

      <div className="container contact-content">
        <section className="contact-info" aria-labelledby="contact-info-heading">
          <h2 id="contact-info-heading">Contact information</h2>
          <ul>
            <li className="contact-item">
              <span className="contact-icon">
                <Icon name="mail" size={22} />
              </span>
              <div>
                <h3>Email</h3>
                <a href={`mailto:${SITE.email}`}>
                  {SITE.email.split('@')[0]}@<wbr />
                  {SITE.email.split('@')[1]}
                </a>
              </div>
            </li>

            <li className="contact-item">
              <span className="contact-icon">
                <Icon name="linkedin" size={20} />
              </span>
              <div>
                <h3>LinkedIn</h3>
                <a href={SITE.linkedin} target="_blank" rel="noopener noreferrer">
                  linkedin.com/in/<wbr />
                  {SITE.linkedinLabel.replace('linkedin.com/in/', '')}
                </a>
              </div>
            </li>

            <li className="contact-item">
              <span className="contact-icon">
                <Icon name="github" size={20} />
              </span>
              <div>
                <h3>GitHub</h3>
                <a href={SITE.github} target="_blank" rel="noopener noreferrer">
                  {SITE.githubLabel}
                </a>
              </div>
            </li>

            <li className="contact-item">
              <span className="contact-icon">
                <Icon name="pin" size={22} />
              </span>
              <div>
                <h3>{SITE.location}</h3>
                <p>Available for remote work</p>
              </div>
            </li>
          </ul>
        </section>

        <form className="contact-form" onSubmit={handleSubmit}>
          <h2>
            {isSnapshot ? 'Request your free workflow snapshot' : isTalk ? 'Request a call' : 'Send a message'}
          </h2>

          {isSnapshot && (
            <p className="snapshot-note">
              I'll email you a link to the snapshot questionnaire within 1–2 business days. Once you
              send it back, we'll go over it together on a free 30-minute call. To help me tailor
              it, tell me what your business does, about how many people work in it, and which task
              takes up the most time.
            </p>
          )}

          {isTalk && (
            <p className="snapshot-note">
              Rather talk than fill in a questionnaire? That works too. Tell me about your business
              and what you'd like help with. I'll reply within 1–2 business days, and on a free
              30-minute call we'll go through the snapshot questions together.
            </p>
          )}

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">
                Name <span aria-hidden="true">*</span>
              </label>
              <input
                type="text"
                id="name"
                name="name"
                autoComplete="name"
                value={formData.name}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={100}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="email">
                Email <span aria-hidden="true">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                required
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="interest">
              I'm interested in… <span className="optional">(optional)</span>
            </label>
            <select
              id="interest"
              name="interest"
              value={formData.interest}
              onChange={handleChange}
              disabled={isSubmitting}
            >
              <option value="">Choose one</option>
              {INTEREST_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="subject">
              Subject <span className="optional">(optional)</span>
            </label>
            <input
              type="text"
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              maxLength={200}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="message">
              Message <span aria-hidden="true">*</span>
            </label>
            <textarea
              id="message"
              name="message"
              rows="6"
              value={formData.message}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={2000}
              disabled={isSubmitting}
              placeholder={
                isSnapshot || isTalk
                  ? 'What your business does, how many people work in it, and the task that eats up the most time.'
                  : "A little about you or your business, and what you'd like AI to help with."
              }
            />
          </div>

          <div
            className={`form-status ${status ? `form-status--${status.type}` : ''}`}
            role={status && status.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {status && status.message}
          </div>

          {offer && (
            <div className="snapshot-offer" role="region" aria-label="Free workflow snapshot">
              {offer.state === 'sent' ? (
                <p>Done. I'll send you the snapshot link along with my reply.</p>
              ) : (
                <>
                  <h3>Want to give me a head start?</h3>
                  <p>
                    The free Workflow Snapshot takes about 10 minutes, mostly taps. It shows me how
                    your business runs today, so our first call can start with specifics instead of
                    "so, tell me about your business."
                  </p>
                  {offer.state === 'error' && (
                    <p className="snapshot-offer-error">
                      That didn't go through. Try again, or just mention it when I reply.
                    </p>
                  )}
                  <div className="snapshot-offer-actions">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={requestSnapshot}
                      disabled={offer.state === 'sending'}
                    >
                      {offer.state === 'sending' ? 'Sending…' : 'Yes, send me the snapshot'}
                    </button>
                    <button type="button" className="snapshot-offer-dismiss" onClick={() => setOffer(null)}>
                      No thanks
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Sending…' : isSnapshot ? 'Request snapshot' : isTalk ? 'Request a call' : 'Send message'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Contact;

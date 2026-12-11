// src/pages/Services.js
import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/common/Icon';
import ReviewsSection from '../components/common/ReviewsSection';
import { SERVICES, SITE } from '../config/site';
import './Services.css';

const AUDIENCES = [
  'Small business owners',
  'Solopreneurs & freelancers',
  'Nonprofits & community organizations',
  'Individuals building their own AI skills'
];

const STEPS = [
  {
    title: 'Free workflow snapshot',
    text: 'A short questionnaire about how your work gets done, then a free 30-minute call to go over it together. No pitch, no pressure.'
  },
  {
    title: 'Roadmap',
    text: 'I turn your snapshot into a plan built around your top three wins, so we agree on where to start.'
  },
  {
    title: 'Build & teach',
    text: 'I set up what we agreed on and make sure you and your team know how to use it.'
  },
  {
    title: 'Support',
    text: 'Check-ins as you grow, so the tools keep up with the business.'
  }
];

// Packages and pricing. No prices yet: each card's `pricing` line is where a
// "Starting at $___" figure can go later.
const PACKAGES = [
  {
    id: 'learn',
    icon: 'literacy',
    name: 'Learn',
    tagline: 'Get you and your team confident with AI.',
    includes: [
      'One-on-one coaching sessions',
      'Half-day, hands-on team workshops',
      'Built around the tools you already use'
    ],
    pricing: 'Per session or multi-session package'
  },
  {
    id: 'apply',
    icon: 'implementation',
    name: 'Apply',
    tagline: 'Put AI to work on a real problem in your business.',
    includes: [
      'AI roadmap: your snapshot turned into a step-by-step plan around your top three wins',
      'Hands-on setup: I put those wins in place, tested and handed off',
      'Your roadmap fee is credited toward setup if you go ahead within 30 days'
    ],
    pricing: 'Fixed quote per project',
    featured: 'Most common starting point'
  },
  {
    id: 'grow',
    icon: 'enablement',
    name: 'Grow',
    tagline: 'A dependable AI partner as your business grows.',
    includes: [
      'Reserved hours each month, so help is there when you need it',
      'A change or new use case each month',
      'Hourly help for quick questions'
    ],
    pricing: 'Monthly plan or hourly'
  }
];

const TERMS = [
  'Terms shaped around your needs',
  'Start with the AI tools you already pay for',
  'A clear quote before any work begins',
  'Deposit up front, balance on delivery'
];

const Services = () => {
  const { hash } = useLocation();

  // Scroll to a service when linked as /services#id.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
  }, [hash]);

  return (
    <div className="services-page">
      <header className="page-header container">
        <p className="eyebrow">Services</p>
        <h1>AI help that fits the size of your business.</h1>
        <p>
          Four ways to work together, from a single coaching session to hands-on setup and ongoing
          support. Every engagement is scoped small and explained in plain English.
        </p>
        <Link to="/services#pricing" className="pricing-jump">
          See packages and pricing <Icon name="arrow" size={16} />
        </Link>
      </header>

      <section className="container" aria-label="Services">
        <ul className="services-grid">
          {SERVICES.map((service, index) => (
            <li key={service.id} id={service.id} className="service-card">
              <div className="service-card-top">
                <span className="service-icon">
                  <Icon name={service.icon} size={28} />
                </span>
                <span className="service-number">0{index + 1}</span>
              </div>
              <h2>{service.title}</h2>
              <p>{service.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="section" data-track-section="Who I work with">
        <div className="container audience">
          <div className="audience-text">
            <p className="eyebrow">Who I work with</p>
            <h2>Built for the people enterprise consulting usually doesn't reach.</h2>
          </div>
          <ul className="audience-list">
            {AUDIENCES.map((item) => (
              <li key={item}>
                <span className="audience-check">
                  <Icon name="check" size={18} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">How it works</p>
            <h2>Simple, step by step</h2>
          </div>
          <ol className="steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="step">
                <span className="step-number" aria-hidden="true">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section pricing" id="pricing" aria-labelledby="pricing-heading">
        <div className="container">
          <div className="section-header">
            <p className="eyebrow">Packages and pricing</p>
            <h2 id="pricing-heading">AI help that fits your business and your budget</h2>
            <p>
              No one-size-fits-all pricing. Start with a free workflow snapshot, then choose the
              package, or mix of packages, that fits. You'll always see a clear quote before any
              work begins.
            </p>
          </div>

          <div className="snapshot-card">
            <span className="service-icon">
              <Icon name="assessment" size={26} />
            </span>
            <div className="snapshot-text">
              <p className="snapshot-label">Start here</p>
              <h3>Free workflow snapshot</h3>
              <p>
                A short online questionnaire about how your work gets done today: about 10 minutes,
                mostly taps. Once you send it, we go over it together on a free 30-minute call, so
                you can see where AI could help before you spend anything.
              </p>
              <p className="snapshot-alt">
                Most questions are optional. Prefer to talk instead?{' '}
                <Link to="/contact?interest=talk">Request a call</Link>
              </p>
            </div>
            <a href={SITE.snapshotUrl} className="btn btn-primary">
              Start your free snapshot
            </a>
          </div>

          <ul className="packages-grid">
            {PACKAGES.map((pkg) => (
              <li
                key={pkg.id}
                id={`package-${pkg.id}`}
                className={`package-card${pkg.featured ? ' package-card-featured' : ''}`}
              >
                <div className="package-card-top">
                  <span className="service-icon">
                    <Icon name={pkg.icon} size={24} />
                  </span>
                  {pkg.featured && <span className="package-badge">{pkg.featured}</span>}
                </div>
                <h3>{pkg.name}</h3>
                <p className="package-tagline">{pkg.tagline}</p>
                <ul className="package-includes">
                  {pkg.includes.map((item) => (
                    <li key={item}>
                      <Icon name="check" size={16} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="package-pricing">{pkg.pricing}</p>
              </li>
            ))}
          </ul>

          <div className="flexible-terms">
            <div className="flexible-terms-text">
              <h3>Flexible by design</h3>
              <p>
                Every engagement is shaped around what you need, not a fixed contract. A monthly
                plan reserves time on my calendar for you, so help is there when you need it.
                That's the reason for an ongoing commitment, not to lock you in. Your plan can
                grow, shrink or pause as your business changes.
              </p>
            </div>
            <ul className="terms-list">
              {TERMS.map((term) => (
                <li key={term}>
                  <span className="audience-check">
                    <Icon name="check" size={16} />
                  </span>
                  {term}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Client reviews: renders nothing until switched on in src/config/reviews.js */}
      <ReviewsSection className="section-alt" />

      <section className="section" data-track-section="Closing call to action">
        <div className="container">
          <div className="cta-panel">
            <h2>Not sure where AI fits yet? That's what the snapshot is for.</h2>
            <p>
              Start your free workflow snapshot. Once you send it, we'll go over it together
              on a free 30-minute call and find the best place to start.
            </p>
            <a href={SITE.snapshotUrl} className="btn btn-primary">
              Start your free snapshot
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Services;

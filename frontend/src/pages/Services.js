// src/pages/Services.js
import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/common/Icon';
import { SERVICES } from '../config/site';
import Analytics from '../services/Analytics';
import './Services.css';

const AUDIENCES = [
  'Small business owners',
  'Solopreneurs & freelancers',
  'Nonprofits & community organizations',
  'Individuals building their own AI skills'
];

const STEPS = [
  {
    title: 'Free 30-minute intro call',
    text: 'Tell me about your work and what you want from AI. No pitch, no pressure.'
  },
  {
    title: 'Assess',
    text: 'We look at how things run today and agree on the one or two places to start.'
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

const Services = () => {
  const { hash } = useLocation();

  useEffect(() => {
    Analytics.trackPageView('/services');
  }, []);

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

      <section className="section">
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

      <section className="section">
        <div className="container">
          <div className="cta-panel">
            <h2>Not sure where AI fits yet? That's what the first call is for.</h2>
            <p>Book a free 30-minute intro call and we'll figure out the best place to start.</p>
            <Link to="/contact" className="btn btn-primary">
              Book a free intro call
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Services;

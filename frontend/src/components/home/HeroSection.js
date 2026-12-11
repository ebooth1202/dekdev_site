// src/components/home/HeroSection.js
import React from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';
import './HeroSection.css';

const STATS = [
  { value: 'Sr. AI Designer', label: 'National tech consulting firm' },
  { value: 'Claude Certified', label: 'Developer – Professional' },
  { value: '10+ yrs', label: 'Healthcare & operations' },
  { value: 'CSM', label: 'Certified Scrum Master' }
];

const HeroSection = () => {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-content">
          <div className="hero-text">
            <p className="eyebrow">On Dek Solutions</p>
            <h1 className="hero-title">
              <span className="hero-title-accent">AI enablement</span> for small businesses and the
              people behind them.
            </h1>
            <p className="hero-description">
              I help owners, solo operators and small teams understand AI, find where it actually
              saves time, and put it to work — without the enterprise price tag or the jargon.
            </p>
            <div className="hero-buttons">
              <a href={SITE.snapshotUrl} className="btn btn-primary">
                Start with a free snapshot
              </a>
              <Link to="/services" className="btn btn-secondary">
                How I can help
              </Link>
            </div>
            <p className="hero-credibility">
              Ethan Booth · Founder, On Dek Solutions · Sr. AI Designer at a national tech consulting firm
            </p>
          </div>

          <div className="hero-image">
            <div className="photo-container">
              <img
                src="/professional-photo.jpg"
                alt="Ethan Booth"
                className="professional-photo"
                width="320"
                height="320"
              />
            </div>
          </div>
        </div>

        <ul className="hero-stats">
          {STATS.map((stat) => (
            <li key={stat.value} className="stat">
              <span className="stat-number">{stat.value}</span>
              <span className="stat-label">{stat.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

export default HeroSection;

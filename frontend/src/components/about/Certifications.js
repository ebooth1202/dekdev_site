// src/components/about/Certifications.js
import React from 'react';
import Icon from '../common/Icon';
import './Certifications.css';

// Leave date or credentialId empty to hide that row.
const certifications = [
  {
    title: 'Claude Certified Developer – Professional',
    issuer: 'Anthropic',
    date: '',
    credentialId: '',
    description:
      "Anthropic's professional-level certification for designing and building solutions with Claude.",
    type: 'ai'
  },
  {
    title: 'Certified Scrum Master (CSM)',
    issuer: 'Scrum Alliance',
    date: '2023',
    credentialId: '',
    description:
      'Proficiency in the Scrum framework, facilitating agile ceremonies, and leading high-performing teams.',
    type: 'agile'
  },
  {
    title: 'Registered Nurse (RN)',
    issuer: 'State Board of Nursing',
    date: '2021',
    credentialId: '',
    description:
      'Licensed to practice nursing, with a background in critical care and emergency medicine.',
    type: 'healthcare'
  }
];

const TYPE_ICONS = {
  ai: 'sparkle',
  agile: 'enablement',
  healthcare: 'heart'
};

const Certifications = () => {
  return (
    <section className="certifications about-section" aria-labelledby="certifications-heading">
      <div className="section-header">
        <p className="eyebrow">Credentials</p>
        <h2 id="certifications-heading">Certifications & Licenses</h2>
        <p>Credentials spanning AI, agile delivery and healthcare.</p>
      </div>

      <ul className="certifications-grid">
        {certifications.map((cert) => (
          <li key={cert.title} className={`certification-card certification-card--${cert.type}`}>
            <div className="cert-header">
              <div className="cert-icon" aria-hidden="true">
                <Icon name={TYPE_ICONS[cert.type] || 'badge'} size={22} />
              </div>
              <div className="cert-info">
                <h3>{cert.title}</h3>
                <p className="cert-issuer">{cert.issuer}</p>
                {cert.date && <p className="cert-date">Issued {cert.date}</p>}
              </div>
            </div>

            <p className="cert-description">{cert.description}</p>
            {cert.credentialId && (
              <p className="cert-credential">
                <span className="credential-label">Credential ID:</span>{' '}
                <span className="credential-id">{cert.credentialId}</span>
              </p>
            )}
          </li>
        ))}
      </ul>

      <p className="certification-note">
        Healthcare licensure is kept in good standing, and I keep adding AI and technology
        credentials as the tools evolve.
      </p>
    </section>
  );
};

export default Certifications;

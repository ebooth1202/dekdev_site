// src/components/about/PersonalInfo.js
import React from 'react';
import Icon from '../common/Icon';
import './PersonalInfo.css';

const FOCUS_AREAS = [
  {
    icon: 'sparkle',
    title: 'AI & Technology',
    points: [
      'Sr. AI Designer at a national tech consulting firm',
      'Claude Certified Developer – Professional',
      'Hands-on builder: Python, React & FastAPI'
    ]
  },
  {
    icon: 'truck',
    title: 'Operations & Logistics',
    points: [
      'Operations director for a logistics company',
      'Grew gross income more than 500%',
      'Process design & systems implementation'
    ]
  },
  {
    icon: 'heart',
    title: 'Healthcare',
    points: [
      'Paramedic, flight medic & RN',
      'ICU & emergency departments',
      'Hospital patient logistics'
    ]
  }
];

const PersonalInfo = () => {
  return (
    <section className="personal-info" aria-labelledby="my-story-heading">
      <div className="personal-content">
        <div className="personal-text">
          <h2 id="my-story-heading">My Story</h2>
          <p>
            I'm Ethan Booth, founder of On Dek Solutions. By day I'm a Senior AI Designer at a national
            technology consulting firm, designing AI solutions for larger organizations. On Dek Solutions is my
            independent practice, built for the individuals and small businesses that enterprise
            consulting usually doesn't reach.
          </p>
          <p>
            My path here wasn't typical: paramedic, flight medic, ICU and ER nurse, then operations
            director for a logistics company that grew more than 500%. Every one of those roles came
            down to the same thing — clear communication and dependable systems under pressure.
          </p>
          <p>
            That's how I approach AI: start with the real work, choose the simplest tool that fits,
            and make sure the people using it understand it. I'm a Claude Certified Developer –
            Professional, and my goal is to raise AI literacy and make the benefits of AI available
            to the small business owner, not just the enterprise.
          </p>
        </div>

        <div className="personal-side">
          <figure className="about-photo">
            <div className="about-photo-ring">
              <img src="/professional-photo.jpg" alt="Ethan Booth" width="240" height="240" />
            </div>
            <figcaption>
              <strong>Ethan Booth</strong>
              <span>Founder, On Dek Solutions</span>
            </figcaption>
          </figure>

        <ul className="personal-stats">
          {FOCUS_AREAS.map((area) => (
            <li key={area.title} className="focus-card">
              <h3>
                <span className="focus-icon">
                  <Icon name={area.icon} size={20} />
                </span>
                {area.title}
              </h3>
              <ul>
                {area.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        </div>
      </div>
    </section>
  );
};

export default PersonalInfo;

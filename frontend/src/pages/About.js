// src/pages/About.js
import React, { useEffect } from 'react';
import PersonalInfo from '../components/about/PersonalInfo';
import WorkHistory from '../components/about/WorkHistory';
import Skills from '../components/about/Skills';
import Certifications from '../components/about/Certifications';
import Icon from '../components/common/Icon';
import Analytics from '../services/Analytics';
import './About.css';

const About = () => {
  useEffect(() => {
    Analytics.trackPageView('/about');
  }, []);

  return (
    <div className="about">
      <header className="page-header container">
        <p className="eyebrow">About</p>
        <h1>From flight medic to AI designer — and now helping small businesses put AI to work.</h1>
      </header>

      <div className="container">
        <PersonalInfo />

        <aside className="independence-notice" aria-labelledby="independence-heading">
          <span className="independence-icon">
            <Icon name="shield" size={26} />
          </span>
          <div>
            <h2 id="independence-heading">An independent business</h2>
            <p>
              On Dek Solutions is an independent business owned and operated by Ethan Booth. It is
              not affiliated with, endorsed by, or acting on behalf of Centric Consulting. Centric
              serves mid-size and enterprise organizations; On Dek Solutions focuses on individuals
              and small businesses. No Centric proprietary methods, materials, tools, or client
              information are used in On Dek Solutions work.
            </p>
          </div>
        </aside>

        <WorkHistory />
        <Skills />
        <Certifications />
      </div>
    </div>
  );
};

export default About;

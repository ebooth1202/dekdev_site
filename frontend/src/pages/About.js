// src/pages/About.js
import React from 'react';
import PersonalInfo from '../components/about/PersonalInfo';
import WorkHistory from '../components/about/WorkHistory';
import Skills from '../components/about/Skills';
import Certifications from '../components/about/Certifications';
import Icon from '../components/common/Icon';
import './About.css';

const About = () => {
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
              not affiliated with, endorsed by, or acting on behalf of his full-time employer, a
              national technology consulting firm that serves mid-size and enterprise organizations.
              On Dek Solutions focuses on individuals and small businesses, and no proprietary
              methods, materials, tools, or client information from that firm are used in On Dek
              Solutions work.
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

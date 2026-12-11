// src/components/about/WorkHistory.js
import React from 'react';
import TimelineItem from './TimelineItem';
import './WorkHistory.css';

const workExperience = [
  {
    id: 'centric',
    title: 'Senior AI Designer',
    company: 'Centric Consulting',
    period: 'Sept 2025 – Present',
    type: 'ai',
    description: 'Design and deliver AI solutions for mid-size and enterprise organizations.',
    achievements: []
  },
  {
    id: 'advocate',
    title: 'Patient Logistics',
    company: 'Advocate Health | Atrium Health',
    period: '2025',
    type: 'healthcare',
    description:
      'Coordinated safe, efficient and timely movement of patients between cities and across state lines.',
    achievements: [
      'Initiated and documented provider orders, communications and other pertinent data',
      'Used clear, concise, closed-loop communication',
      'Reduced transfer delays for emergent patients'
    ]
  },
  {
    id: 'advanced-transportation',
    title: 'Operations Director | Project Management',
    company: 'Advanced Transportation LLC',
    period: '2022 – 2025',
    type: 'operations',
    description:
      'Helped a startup grow by developing, testing and implementing processes with built-in feedback loops.',
    achievements: [
      'Grew gross income by more than 500%',
      'Designed and implemented a complete TMS overhaul',
      "Wrote the company's policies and procedures handbook"
    ]
  },
  {
    id: 'travel-icu',
    title: 'Travel ICU Nurse',
    company: 'Atrium Health',
    period: '2022',
    type: 'healthcare',
    description:
      'Contract RN role: integrated quickly into a new system to care for critically ill and injured patients.',
    achievements: [
      'Coordinated complex care in the ICUs of a Level 1 Trauma teaching hospital',
      'Led multidisciplinary collaboration, keeping communication seamless between departments',
      'Followed HIPAA-compliant data handling'
    ]
  },
  {
    id: 'travel-er',
    title: 'Travel ER Nurse',
    company: 'Bon Secours Mercy Health',
    period: '2021 – 2022',
    type: 'healthcare',
    description: 'Provided critical and emergent care in a Level 1 Trauma ER, specializing in trauma care.',
    achievements: [
      'Selected to train and mentor new-hire and graduate nurses',
      'Coordinated emergency response in high-pressure, time-sensitive settings',
      'Mentored 10+ new graduate nurses'
    ]
  }
];

const WorkHistory = () => {
  return (
    <section className="work-history about-section" aria-labelledby="experience-heading">
      <div className="section-header">
        <p className="eyebrow">Experience</p>
        <h2 id="experience-heading">Professional Journey</h2>
        <p>From bedside care to AI design: the path that shaped how I work.</p>
      </div>

      <ol className="timeline">
        {workExperience.map((job, index) => (
          <TimelineItem key={job.id} job={job} isLast={index === workExperience.length - 1} />
        ))}
      </ol>
    </section>
  );
};

export default WorkHistory;

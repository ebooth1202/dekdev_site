// src/components/about/Skills.js
import React from 'react';
import './Skills.css';

const SKILL_GROUPS = [
  {
    title: 'AI & Automation',
    skills: ['LLMs', 'Prompt & workflow design', 'Agentic systems', 'Claude', 'Python']
  },
  {
    title: 'Build',
    skills: ['React', 'FastAPI', 'REST APIs', 'SQL']
  },
  {
    title: 'Delivery',
    skills: [
      'Certified Scrum Master',
      'Project management',
      'Systems implementation',
      'Process design',
      'Jira/Confluence'
    ]
  },
  {
    title: 'Domain',
    skills: ['Healthcare', 'Logistics & transportation', 'Operations']
  }
];

const Skills = () => {
  return (
    <section className="skills about-section" aria-labelledby="skills-heading">
      <div className="section-header">
        <p className="eyebrow">Skills</p>
        <h2 id="skills-heading">Skills & Expertise</h2>
        <p>A builder's toolkit, grounded in years of real-world operations.</p>
      </div>

      <div className="skill-groups">
        {SKILL_GROUPS.map((group) => (
          <div key={group.title} className="skill-group">
            <h3>{group.title}</h3>
            <ul className="tag-list">
              {group.skills.map((skill) => (
                <li key={skill} className="tag">
                  {skill}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Skills;

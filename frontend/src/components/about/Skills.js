// src/components/about/Skills.js
// "What I bring": four capability cards (what I do, not a checklist), then a slowly
// scrolling sample of tools and industries that signals range without pretending to be
// the full list. Add or remove names in TOOLBOX freely; nothing else depends on it.
import React from 'react';
import Icon from '../common/Icon';
import './Skills.css';

const CAPABILITIES = [
  {
    icon: 'sparkle',
    title: 'AI & automation',
    text: 'Designing assistants, agents and automated workflows people actually use, from the first prompt to everyday use.'
  },
  {
    icon: 'implementation',
    title: 'Modernization & build',
    text: 'Bringing older systems forward and building new ones, from mainframe COBOL and Java to modern web apps and APIs.'
  },
  {
    icon: 'enablement',
    title: 'Delivery',
    text: 'Running projects end to end with agile teams: planning, documentation, rollout and making sure it sticks.'
  },
  {
    icon: 'users',
    title: 'Industries',
    text: "Healthcare, banking, insurance, logistics and more, so I've seen how very different businesses really run."
  }
];

// Rows drift in alternating directions; the AI row is highlighted. A sample, not the full list.
const TOOLBOX = [
  {
    kind: 'ai',
    items: [
      'Claude', 'Claude Code', 'LLMs', 'Generative AI', 'AI agents', 'Agentic workflows',
      'Multi-agent orchestration', 'Model Context Protocol (MCP)', 'Tool use & function calling',
      'RAG (retrieval-augmented generation)', 'Embeddings & vector search', 'Prompt engineering',
      'Context engineering', 'AI evaluations (evals)', 'Guardrails & human-in-the-loop',
      'Document extraction', 'Chatbots & assistants', 'Workflow automation'
    ]
  },
  {
    kind: 'build',
    items: [
      'Python', 'App modernization', 'COBOL', 'Java', 'Struts', 'IBM ACE', 'React', 'FastAPI',
      'REST APIs', 'SQL'
    ]
  },
  {
    kind: 'delivery',
    items: [
      'Azure DevOps', 'Wikis & documentation', 'Jira', 'Confluence', 'Scrum (CSM)',
      'Project management', 'Systems implementation', 'Process design', 'Healthcare', 'Banking',
      'Insurance', 'Logistics & transportation', 'Operations'
    ]
  }
];

const Skills = () => {
  return (
    <section className="skills about-section" aria-labelledby="skills-heading">
      <div className="section-header">
        <p className="eyebrow">Experience</p>
        <h2 id="skills-heading">What I bring</h2>
        <p>
          Range across industries and every layer of the stack, from mainframe code to modern AI
          agents. The point isn't the list; it's knowing which tool fits your business.
        </p>
      </div>

      <ul className="capabilities">
        {CAPABILITIES.map((c) => (
          <li key={c.title} className="capability">
            <span className="capability-icon" aria-hidden="true">
              <Icon name={c.icon} size={22} />
            </span>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </li>
        ))}
      </ul>

      <div className="toolbox">
        <p className="toolbox-label">A sample of what I've worked with</p>
        {TOOLBOX.map((row, i) => (
          <div
            key={row.kind}
            className={`toolbox-row toolbox-row--${row.kind} ${i % 2 ? 'toolbox-row--reverse' : ''}`}
          >
            {/* The list is repeated once (hidden from screen readers) so the loop is seamless. */}
            <div className="toolbox-track">
              <ul className="toolbox-list">
                {row.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <ul className="toolbox-list toolbox-list--copy" aria-hidden="true">
                {row.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>
        ))}
        <p className="toolbox-more">…and plenty more. Not sure if I've worked with your tools? Just ask.</p>
      </div>
    </section>
  );
};

export default Skills;

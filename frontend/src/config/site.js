// src/config/site.js
// Business details used across the site (header, footer, contact page).

export const SITE = {
  name: 'On Dek Solutions',
  url: 'https://www.ondeksolutions.org',
  email: 'ethan.booth@ondeksolutions.org',
  linkedin: 'https://www.linkedin.com/in/ethan-booth-7bb00499/',
  linkedinLabel: 'linkedin.com/in/ethan-booth-7bb00499',
  github: 'https://github.com/ebooth1202',
  githubLabel: 'github.com/ebooth1202',
  location: 'Charlotte, NC'
};

export const NAV_ITEMS = [
  { path: '/', label: 'Home' },
  { path: '/services', label: 'Services' },
  { path: '/about', label: 'About' },
  { path: '/contact', label: 'Contact' }
];

// The four services, shared by the home preview and the /services page.
export const SERVICES = [
  {
    id: 'literacy',
    icon: 'literacy',
    title: 'AI Literacy & Coaching',
    short: 'Plain-English training for you or your team, one-on-one or in small groups.',
    description:
      "Plain-English training for you or your team: what AI can and can't do, how to use it safely, and how to get good results from tools like ChatGPT, Claude and Copilot. One-on-one sessions or small-group workshops."
  },
  {
    id: 'assessment',
    icon: 'assessment',
    title: 'AI Opportunity Assessment',
    short: 'Find where AI saves time or money first, with a short, prioritized roadmap.',
    description:
      'We walk through how your business actually runs and pinpoint where AI saves time or money first, with a short, prioritized roadmap.'
  },
  {
    id: 'implementation',
    icon: 'implementation',
    title: 'AI Implementation',
    short: 'Assistants, automations and integrations that fit the tools you already use.',
    description:
      'Hands-on setup of assistants, automations and integrations that fit the tools you already use — scoped small, delivered fast.'
  },
  {
    id: 'enablement',
    icon: 'enablement',
    title: 'Ongoing AI Enablement',
    short: 'Light-touch support as you grow, so your team stays confident.',
    description:
      'Light-touch support as you grow: refining workflows, adding new use cases, and keeping your team confident.'
  }
];

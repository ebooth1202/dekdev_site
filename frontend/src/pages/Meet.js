// src/pages/Meet.js
// /meet: the page behind the QR code Ethan shows on his phone when he meets someone in
// person. Calm and friendly rather than jokey (that's the sweatshirt page, /hi), with three
// things to do: save his contact card, book the free 30-minute call, or start the free
// Workflow Snapshot (plus a quiet link into the site).
// Like the QR pages it stands alone (no header, footer or chat), is linked from nowhere,
// is served with noindex and is left out of the chatbot's notes.
// Tracking: the backend gives a visit that starts here the source "In person"
// (backend/services/traffic_db.py, QR_CODES), and each button sends "qr_enter" with what
// was tapped: 'Contact card', 'Booking page', 'Workflow Snapshot' or '/' (Home).
import React from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '../config/site';
import { trackEvent } from '../analytics';
import { useHiddenPageMeta } from './Hi';
import './Meet.css';

export const MEET_PATH = '/meet';
export const isMeetPage = (pathname) => pathname.toLowerCase().replace(/\/+$/, '') === MEET_PATH;

// The .vcf lives in frontend/public. On an iPhone it opens the "Add to Contacts" sheet.
const CARD_URL = '/ethan-booth.vcf';

const tap = (target) => () => trackEvent('qr_enter', { tg: target });

const Icon = ({ name }) => {
  const paths = {
    card: 'M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 8v6M22 11h-6',
    calendar: 'M8 3v3M16 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
    snapshot: 'M9 11l2 2 4-4M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z'
  };
  return (
    <svg className="meet-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
};

const Action = ({ href, icon, title, sub, target, primary }) => (
  <a
    href={href}
    className={`meet-action${primary ? ' is-primary' : ''}`}
    data-track={`Meet: ${title}`}
    onClick={tap(target)}
  >
    <Icon name={icon} />
    <span className="meet-action-text">
      <span className="meet-action-title">{title}</span>
      <span className="meet-action-sub">{sub}</span>
    </span>
    <span className="meet-action-arrow" aria-hidden="true">→</span>
  </a>
);

const Meet = () => {
  useHiddenPageMeta('Great to meet you | On Dek Solutions');

  return (
    <main id="main" className="meet-page">
      <div className="meet-inner">
        <img className="meet-photo" src="/meet-photo.jpg" alt="Ethan Booth" width="112" height="112" />
        <p className="meet-name">Ethan Booth · On Dek Solutions</p>

        <h1 className="meet-title">Great to meet you.</h1>
        <p className="meet-body">
          AI doesn't have to feel like a lot. I help small businesses and the people behind them learn it
          and put it to work, in plain English and at whatever pace feels right. If you're curious,
          I'm happy to help.
        </p>

        <div className="meet-actions">
          <Action
            href={CARD_URL}
            icon="card"
            title="Save my contact card"
            sub="Adds me to your contacts"
            target="Contact card"
            primary
          />
          <Action
            href={SITE.bookingUrl}
            icon="calendar"
            title="Book a free 30-minute call"
            sub="Pick a time that suits you"
            target="Booking page"
          />
          <Action
            href={SITE.snapshotUrl}
            icon="snapshot"
            title="Start the free Workflow Snapshot"
            sub="About 10 minutes, mostly taps"
            target="Workflow Snapshot"
          />
        </div>

        <Link to="/" className="meet-site" data-track="Meet: Look around the site" onClick={tap('/')}>
          Or look around the site first
        </Link>
      </div>
    </main>
  );
};

export default Meet;

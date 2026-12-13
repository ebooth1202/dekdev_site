// src/pages/Hi.js
// The pages behind Ethan's QR codes. One page, two sets of words:
//   /hi   the code on Ethan's sweatshirt
//   /hey  the code his wife hands out ("my wife sent you")
// Only people with a code see them: they are not linked from the menu, footer or
// anywhere else, are served with noindex, and are left out of the chatbot's notes.
// They render on their own, without the site header, footer or chat. One tap leads
// into the site. Tracking: the backend gives a visit that starts on one of these
// pages its own source (backend/services/traffic_db.py, QR_CODES); "qr_enter" marks
// a tap-through and "qr_play" a finger through the dots.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParticleLogo from '../components/home/ParticleLogo';
import AvatarWave from '../components/hi/AvatarWave';
import { SITE } from '../config/site';
import { trackEvent, trackOnce } from '../analytics';
import './Hi.css';

const INTRO = 'I run On Dek Solutions, and I help small businesses and the people behind them get hours back with AI. Plain English, no jargon.';

// One opener is picked at random on each visit.
export const QR_PAGES = {
  '/hi': {
    openers: [
      { title: "Yes, you just scanned a stranger's back.", kicker: 'Bold move. I respect it.' },
      { title: "You're reading the back of my sweatshirt.", kicker: "I'm choosing to take that as a compliment." },
      { title: 'Plot twist: my sweatshirt has a website.', kicker: 'And you found it. Nicely done.' },
      { title: 'Hi from the person in front of you.', kicker: 'Yes, the one in the sweatshirt.' }
    ],
    body: `I'm Ethan. ${INTRO}`,
    enter: "Okay, I'm curious",
    ps: "P.S. If I'm still in line, feel free to say hi. I don't bite. I mostly automate.",
    avatar: true // cartoon Ethan turns, knocks and waves (components/hi/AvatarWave.js); /hey too
  },
  '/hey': {
    openers: [
      { title: "My wife sent you, didn't she?", kicker: "She's my best salesperson. Also my only one." },
      { title: "You've met the better half.", kicker: 'Now meet the half who builds the AI stuff.' },
      { title: "Ah. You've been referred by the boss.", kicker: "She'd want me to point out that she's the boss." },
      { title: 'She talks about me? Good things, I hope.', kicker: "Don't answer that." }
    ],
    body: `I'm Ethan, her husband. ${INTRO}`,
    enter: 'Okay, she sold me',
    ps: "P.S. If she's still nearby, tell her I said hi. And that she was right. About whatever it was.",
    avatar: true
  }
};

// '/HI/' -> '/hi'; returns null for any other page.
export const qrPageKey = (pathname) => {
  const key = pathname.toLowerCase().replace(/\/+$/, '');
  return QR_PAGES[key] ? key : null;
};

const EXIT_MS = 600;

// Hidden pages (QR pages, /meet): their own tab title, and kept out of search results.
export function useHiddenPageMeta(title = 'Hi there | On Dek Solutions') {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = prevTitle;
      robots.remove();
    };
  }, [title]);
}

const Hi = ({ page = '/hi' }) => {
  useHiddenPageMeta();
  const navigate = useNavigate();
  const copy = QR_PAGES[page] || QR_PAGES['/hi'];
  const [opener] = useState(() => copy.openers[Math.floor(Math.random() * copy.openers.length)]);
  const [played, setPlayed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [coarse] = useState(() => window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

  const onPlay = useCallback(() => {
    setPlayed(true);
    trackOnce('qr_play');
  }, []);

  const enter = (e) => {
    e.preventDefault();
    if (leaving) return;
    trackEvent('qr_enter', { tg: '/' });
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      navigate('/');
      return;
    }
    setLeaving(true);
    setTimeout(() => navigate('/'), EXIT_MS);
  };

  return (
    <main id="main" className={`hi-page${copy.avatar ? ' has-avatar' : ''}${leaving ? ' is-leaving' : ''}`}>
      <div className="hi-inner">
        <div className="hi-dots">
          <ParticleLogo burst={leaving} onPlay={onPlay} />
          <p className={`hi-hint${played ? ' is-done' : ''}`} aria-hidden="true">
            {coarse ? 'Go on, drag a finger through the dots' : 'Go on, wave your cursor through the dots'}
          </p>
        </div>

        <h1 className="hi-title">{opener.title}</h1>
        <p className="hi-kicker">{opener.kicker}</p>
        <p className="hi-body">{copy.body}</p>

        <div className="hi-actions">
          <Link to="/" className="btn btn-primary hi-enter" onClick={enter} data-track={`QR: ${copy.enter}`}>
            {copy.enter} <span aria-hidden="true">→</span>
          </Link>
          <a
            href={SITE.snapshotUrl}
            className="hi-skip"
            data-track="QR: Workflow Snapshot"
            onClick={() => trackEvent('qr_enter', { tg: 'Workflow Snapshot' })}
          >
            Or skip ahead to the free 10-minute Workflow Snapshot
          </a>
        </div>

        <p className="hi-ps">{copy.ps}</p>
      </div>
      {copy.avatar && <AvatarWave />}
    </main>
  );
};

export default Hi;

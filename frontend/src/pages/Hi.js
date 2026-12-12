// src/pages/Hi.js
// The page behind the QR code on Ethan's sweatshirt (www.ondeksolutions.org/hi).
// Only QR scanners see it: it is not linked from the menu, footer or anywhere else,
// is served with noindex, and is left out of the chatbot's notes. It renders on its
// own, without the site header, footer or chat. One tap leads into the site.
// Tracking: the backend counts a visit that starts here as source "QR scan";
// "qr_enter" marks a tap-through and "qr_play" a finger through the dots.
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParticleLogo from '../components/home/ParticleLogo';
import { SITE } from '../config/site';
import { trackEvent, trackOnce } from '../analytics';
import './Hi.css';

// One opener is picked at random on each visit.
const OPENERS = [
  { title: "Yes, you just scanned a stranger's back.", kicker: 'Bold move. I respect it.' },
  { title: "You're reading the back of my sweatshirt.", kicker: "I'm choosing to take that as a compliment." },
  { title: 'Plot twist: my sweatshirt has a website.', kicker: 'And you found it. Nicely done.' },
  { title: 'Hi from the person in front of you.', kicker: 'Yes, the one in the sweatshirt.' }
];

const EXIT_MS = 600;

function useHiddenPageMeta() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Hi there | On Dek Solutions';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => {
      document.title = prevTitle;
      robots.remove();
    };
  }, []);
}

const Hi = () => {
  useHiddenPageMeta();
  const navigate = useNavigate();
  const [opener] = useState(() => OPENERS[Math.floor(Math.random() * OPENERS.length)]);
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
    <main id="main" className={`hi-page${leaving ? ' is-leaving' : ''}`}>
      <div className="hi-inner">
        <div className="hi-dots">
          <ParticleLogo burst={leaving} onPlay={onPlay} />
          <p className={`hi-hint${played ? ' is-done' : ''}`} aria-hidden="true">
            {coarse ? 'Go on, drag a finger through the dots' : 'Go on, wave your cursor through the dots'}
          </p>
        </div>

        <h1 className="hi-title">{opener.title}</h1>
        <p className="hi-kicker">{opener.kicker}</p>
        <p className="hi-body">
          I'm Ethan. I run On Dek Solutions, and I help small businesses and the people behind them
          get hours back with AI. Plain English, no jargon.
        </p>

        <div className="hi-actions">
          <Link to="/" className="btn btn-primary hi-enter" onClick={enter} data-track="QR: Okay, I'm curious">
            Okay, I'm curious <span aria-hidden="true">→</span>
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

        <p className="hi-ps">
          P.S. If I'm still in line, feel free to say hi. I don't bite. I mostly automate.
        </p>
      </div>
    </main>
  );
};

export default Hi;

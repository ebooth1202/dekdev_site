// src/components/hi/AvatarWave.js
// The cartoon Ethan on the sweatshirt QR page (/hi). Once the words have settled, a small
// "video call" window slides up in the bottom-right corner: he turns around (the QR is on
// his back), knocks on the glass and waves. When the clip ends, the same window shrinks
// into a round bubble of his face (the clip's last frame, so nothing jumps) and stays in
// the corner; tap it to watch again, or tap the window to skip ahead.
// Muted, inline and only loaded when it's about to play (about 150 KB). With reduced
// motion, or if the phone blocks autoplay (iPhone Low Power Mode), it starts as the bubble.
import React, { useEffect, useRef, useState } from 'react';

const SRC = '/avatar/ethan-wave.mp4';
const END_FRAME = '/avatar/ethan-wave-end.jpg';
const START_MS = 1200; // after the headline and buttons have risen in

const AvatarWave = () => {
  const ref = useRef(null);
  // off: not shown yet · window: playing · bubble: resting face in the corner
  const [mode, setMode] = useState('off');

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    v.muted = true; // React doesn't reliably set the muted attribute; autoplay needs it
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setMode('bubble');
      return undefined;
    }
    const t = setTimeout(() => {
      v.src = SRC;
      const p = v.play();
      if (p && p.catch) p.catch(() => setMode('bubble'));
    }, START_MS);
    return () => clearTimeout(t);
  }, []);

  const toEnd = () => {
    const v = ref.current;
    v.pause();
    if (v.duration) v.currentTime = Math.max(0, v.duration - 0.05);
    setMode('bubble');
  };

  const onClick = () => {
    const v = ref.current;
    if (mode === 'window') {
      toEnd();
      return;
    }
    if (!v.getAttribute('src')) v.src = SRC;
    v.currentTime = 0;
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  };

  return (
    <button
      type="button"
      className={`hi-avatar is-${mode}`}
      onClick={onClick}
      aria-label={mode === 'window' ? 'Skip the wave' : 'Watch cartoon Ethan wave again'}
      data-track={mode === 'window' ? 'QR: Skip avatar' : 'QR: Replay avatar'}
    >
      <video
        ref={ref}
        poster={END_FRAME}
        muted
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
        onPlaying={() => setMode('window')}
        onEnded={() => setMode('bubble')}
      />
    </button>
  );
};

export default AvatarWave;

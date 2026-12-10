"use client";

import { useRef, useState } from "react";
import { Play, Pause } from "lucide-react";

// A simple, non-interactive showcase: a looping muted video of the real portal.
// Drop a screen recording at public/portal-demo.mp4 (and optionally a poster
// frame at public/portal-poster.jpg). Until the file exists, a clean placeholder
// stands in, so the section always reads as intentional, never broken.
export function PortalVideo() {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(true);

  function toggle() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  }

  return (
    <div className={`pv${ready ? " is-ready" : ""}`}>
      <video
        ref={ref}
        className="pv__video"
        src="/portal-demo.mp4"
        poster="/portal-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        onCanPlay={() => setReady(true)}
      />
      {ready ? (
        <button type="button" className="pv__toggle" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      ) : (
        <div className="pv__placeholder" aria-hidden>
          <span className="pv__play"><Play size={24} /></span>
          <p>A walkthrough of the real portal</p>
          <span className="pv__sub">The dashboard, The Desk, your lessons and your proof</span>
        </div>
      )}
      <style>{PV_CSS}</style>
    </div>
  );
}

const PV_CSS = `
.pv { position: relative; z-index: 1; width: min(1060px, 100%); margin: 0 auto; aspect-ratio: 1280 / 592; background: #0c1020; border: 1px solid rgba(106,92,255,.3); overflow: hidden; box-shadow: 0 40px 90px -52px rgba(16,8,64,.35), 0 0 38px -12px rgba(106,92,255,.3); animation: pv-aura 5s ease-in-out infinite }
@keyframes pv-aura { 0%, 100% { box-shadow: 0 40px 90px -52px rgba(16,8,64,.35), 0 0 38px -12px rgba(106,92,255,.3) } 50% { box-shadow: 0 40px 90px -52px rgba(16,8,64,.35), 0 0 78px -6px rgba(106,92,255,.55) } }
.pv__video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; opacity: 0; transition: opacity .5s var(--ease) }
.pv.is-ready .pv__video { opacity: 1 }
.pv__placeholder { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; text-align: center; padding: 24px; background: radial-gradient(120% 120% at 50% 0, rgba(106,92,255,.18), transparent 60%), var(--accent-soft) }
.pv__play { display: grid; place-items: center; width: 60px; height: 60px; margin-bottom: 14px; border-radius: 50%; background: var(--grad-accent, var(--accent-deep)); color: #fff; box-shadow: 0 16px 40px -14px rgba(85,70,224,.7) }
.pv__play svg { margin-left: 3px }
.pv__placeholder p { margin: 0; font-family: var(--font-display); font-weight: 700; font-size: clamp(1.1rem, 2vw, 1.4rem); letter-spacing: -.02em; color: var(--ink) }
.pv__sub { font-size: .9rem; color: var(--ink-soft) }
.pv__toggle { position: absolute; left: 16px; bottom: 16px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; border: 0; background: rgba(12,16,32,.55); color: #fff; cursor: pointer; opacity: 0; transition: opacity .25s var(--ease), background .2s }
.pv:hover .pv__toggle { opacity: 1 }
.pv__toggle:hover { background: rgba(12,16,32,.8) }
@media (prefers-reduced-motion: reduce) { .pv__video { opacity: 1; transition: none } .pv { animation: none } }
`;

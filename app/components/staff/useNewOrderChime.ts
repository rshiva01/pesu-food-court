'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const KEY = 'vendor:sound';
const RING_EVERY_MS = 4000;
const MAX_RINGS = 3;

type Ctor = typeof AudioContext;

// New-order alert for a noisy counter. WebAudio chime (no audio file).
// Browsers keep audio blocked until someone taps the page, and a reload resets
// that — so we report `blocked` and unlock on the first tap anywhere.
export function useNewOrderChime(ids: string[] | undefined) {
  const [enabled, setEnabled] = useState(true); // on by default
  const [running, setRunning] = useState(false);
  const [unacked, setUnacked] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const seen = useRef<Set<string> | null>(null);
  const ringTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === '0') setEnabled(false);
    } catch {}
  }, []);

  const ensureCtx = useCallback(() => {
    if (!ctx.current) {
      const C: Ctor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
      if (!C) return null;
      const c = new C();
      c.onstatechange = () => setRunning(c.state === 'running');
      ctx.current = c;
    }
    setRunning(ctx.current.state === 'running');
    return ctx.current;
  }, []);

  const unlock = useCallback(() => {
    const c = ensureCtx();
    if (c && c.state !== 'running') void c.resume().then(() => setRunning(c.state === 'running'));
  }, [ensureCtx]);

  // Three rising notes, loud enough for a busy food court (~1 s).
  const play = useCallback(() => {
    const c = ctx.current;
    if (!c || c.state !== 'running') return;
    [784, 1047, 1319].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      const t = c.currentTime + i * 0.22;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.6, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.6);
    });
    try {
      navigator.vibrate?.([200, 100, 200]);
    } catch {}
  }, []);

  const stopRinging = useCallback(() => {
    if (ringTimer.current) clearInterval(ringTimer.current);
    ringTimer.current = null;
  }, []);

  const ring = useCallback(() => {
    stopRinging();
    let rings = 1;
    play();
    ringTimer.current = setInterval(() => {
      if (++rings > MAX_RINGS) return stopRinging();
      play();
    }, RING_EVERY_MS);
  }, [play, stopRinging]);

  // Someone touched the queue: stop ringing and the title flash.
  const ack = useCallback(() => {
    stopRinging();
    setUnacked(0);
  }, [stopRinging]);

  const toggle = useCallback(() => {
    setEnabled((on) => {
      const next = !on;
      try {
        localStorage.setItem(KEY, next ? '1' : '0');
      } catch {}
      if (next) {
        unlock();
        setTimeout(play, 80);
      } else stopRinging();
      return next;
    });
  }, [play, stopRinging, unlock]);

  const test = useCallback(() => {
    unlock();
    setTimeout(play, 80);
  }, [play, unlock]);

  // Unlock audio on the first tap/key anywhere on the page.
  useEffect(() => {
    if (!enabled || running) return;
    const h = () => unlock();
    document.addEventListener('pointerdown', h, { capture: true });
    document.addEventListener('keydown', h, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', h, { capture: true });
      document.removeEventListener('keydown', h, { capture: true });
    };
  }, [enabled, running, unlock]);

  // Detect new orders.
  useEffect(() => {
    if (!ids) return;
    if (seen.current === null) {
      seen.current = new Set(ids); // first load: no alert for existing orders
      return;
    }
    const fresh = ids.filter((id) => !seen.current!.has(id));
    if (!fresh.length) return;
    fresh.forEach((id) => seen.current!.add(id));
    setUnacked((n) => n + fresh.length);
    if (enabled) ring();
  }, [ids, enabled, ring]);

  // Flash the tab title while new orders are unacknowledged.
  useEffect(() => {
    if (!unacked) return;
    const original = document.title;
    const alert = `(${unacked}) New order${unacked === 1 ? '' : 's'}`;
    let on = true;
    document.title = alert;
    const t = setInterval(() => {
      on = !on;
      document.title = on ? alert : original;
    }, 1000);
    return () => {
      clearInterval(t);
      document.title = original;
    };
  }, [unacked]);

  useEffect(() => stopRinging, [stopRinging]);

  return { enabled, blocked: enabled && !running, unacked, toggle, test, ack };
}

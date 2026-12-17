import { For, Show, createEffect, createSignal, onCleanup, onMount } from 'solid-js';
import type { Lang, UiKey } from '../i18n';
import { t } from '../i18n';
import type { StandEffect, StandMeta } from '../types';

type Effect = 'plasma' | 'tunnel' | 'stars';

const isEffectId = (id: string): id is Effect => id === 'plasma' || id === 'tunnel' || id === 'stars';

export default function DemoStand(props: { lang: Lang; reduceMotion: boolean; meta?: StandMeta }) {
  const defaultSpeed = () => {
    const value = props.meta?.defaultSpeed ?? 1;
    return Math.min(2, Math.max(0.25, value));
  };
  const [effect, setEffect] = createSignal<Effect>(
    isEffectId(props.meta?.defaultEffect || '') ? (props.meta!.defaultEffect as Effect) : 'plasma'
  );
  const [running, setRunning] = createSignal(false);
  const [speed, setSpeed] = createSignal(defaultSpeed());
  const [frameCount, setFrameCount] = createSignal(0);
  const [fps, setFps] = createSignal(0);
  let canvas!: HTMLCanvasElement;
  let raf = 0;
  let time = 0;
  let frames = 0;
  let fpsFrames = 0;
  let fpsWindowStart = 0;
  let offscreen: HTMLCanvasElement | null = null;
  let offctx: CanvasRenderingContext2D | null = null;
  let stars: { x: number; y: number; z: number }[] = [];
  let visible = true;

  const fallbackEffects = (): StandEffect[] => [
    { id: 'plasma', title: t(props.lang, 'demoPlasma'), description: t(props.lang, 'demoPlasmaDesc') },
    { id: 'tunnel', title: t(props.lang, 'demoTunnel'), description: t(props.lang, 'demoTunnelDesc') },
    { id: 'stars', title: t(props.lang, 'demoStars'), description: t(props.lang, 'demoStarsDesc') }
  ];
  const supportedEffects = (): StandEffect[] => {
    const fromMeta = (props.meta?.effects || []).filter((e) => isEffectId(e.id));
    if (props.lang === 'en' || fromMeta.length === 0) return fallbackEffects();
    return fromMeta;
  };
  const effectKey = (id: Effect): UiKey => (id === 'plasma' ? 'demoPlasma' : id === 'tunnel' ? 'demoTunnel' : 'demoStars');
  const effectDescKey = (id: Effect): UiKey => (id === 'plasma' ? 'demoPlasmaDesc' : id === 'tunnel' ? 'demoTunnelDesc' : 'demoStarsDesc');
  const effectLabel = (id: Effect) => {
    const fallback = t(props.lang, effectKey(id));
    if (props.lang === 'en') return fallback;
    return supportedEffects().find((e) => e.id === id)?.title || fallback;
  };
  const effectDescription = () => {
    const fallback = t(props.lang, effectDescKey(effect()));
    if (props.lang === 'en') return fallback;
    return supportedEffects().find((e) => e.id === effect())?.description || fallback;
  };
  const standTitle = () => (props.lang === 'en' ? t(props.lang, 'demoWindowTitle') : props.meta?.title || t(props.lang, 'demoWindowTitle'));
  const standSummary = () => (props.lang === 'en' ? t(props.lang, 'demoStandDescription') : props.meta?.summary || t(props.lang, 'demoStandDescription'));

  const drawStatic = () => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,240,255,.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, W - 56, H - 56);
    ctx.fillStyle = 'rgba(232,251,255,.85)';
    ctx.font = '16px "JetBrains Mono Variable", Consolas, monospace';
    ctx.fillText(t(props.lang, 'demoCanvasIdle'), 56, H / 2 + 6);
    ctx.fillStyle = 'rgba(0,240,255,.35)';
    ctx.font = '12px "JetBrains Mono Variable", Consolas, monospace';
    ctx.fillText(`${t(props.lang, 'demoEffect').toUpperCase()}: ${effectLabel(effect()).toUpperCase()} · ${t(props.lang, 'demoSpeed').toUpperCase()}: ${speed().toFixed(2)}×`, 56, H - 48);
  };

  const drawFrame = () => {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    time += 0.045 * speed();
    frames++;
    if (effect() === 'stars') {
      if (!stars.length) {
        for (let i = 0; i < 180; i++) stars.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
      }
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        s.z -= 0.008 * Math.max(0.25, speed());
        if (s.z <= 0.02) { s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; s.z = 1; }
        const k = 1 / s.z;
        const x = W / 2 + s.x * k * W * 0.35;
        const y = H / 2 + s.y * k * H * 0.35;
        const r = Math.min(3, (1 - s.z) * 3 + 0.6);
        const alpha = Math.min(1, (1 - s.z) * 1.4 + 0.1);
        ctx.fillStyle = `rgba(0,240,255,${alpha.toFixed(2)})`;
        ctx.fillRect(x, y, r, r);
      }
    } else {
      if (!offscreen) {
        offscreen = document.createElement('canvas');
        offscreen.width = 160;
        offscreen.height = 90;
        offctx = offscreen.getContext('2d');
      }
      if (offctx) {
        const img = offctx.createImageData(160, 90);
        const data = img.data;
        for (let y = 0; y < 90; y++) {
          for (let x = 0; x < 160; x++) {
            const idx = (y * 160 + x) * 4;
            let r = 0, g = 0, b = 0;
            if (effect() === 'plasma') {
              const v = Math.sin(x * 0.08 + time) + Math.sin(y * 0.12 + time * 1.3) + Math.sin((x + y) * 0.07 + time * 0.8) + Math.sin(Math.sqrt(x * x + y * y) * 0.12 + time * 1.7);
              r = 128 + 127 * Math.sin(v);
              g = 128 + 127 * Math.sin(v + 2.1);
              b = 128 + 127 * Math.sin(v + 4.2);
            } else {
              const cx = x - 80, cy = y - 45;
              const ang = time * 0.6;
              const ca = Math.cos(ang), sa = Math.sin(ang);
              const u = (cx * ca - cy * sa) * (1 + Math.sin(time * 0.7) * 0.4);
              const w = (cx * sa + cy * ca) * (1 + Math.sin(time * 0.7) * 0.4);
              const checker = (Math.floor(u / 10) + Math.floor(w / 10)) & 1;
              const shade = 0.55 + 0.45 * Math.sin(u * 0.12 + time);
              if (checker) { r = 0; g = 240 * shade; b = 255 * shade; }
              else { r = 255 * shade; g = 43 * shade; b = 214 * shade; }
            }
            data[idx] = r; data[idx + 1] = g; data[idx + 2] = b; data[idx + 3] = 255;
          }
        }
        offctx.putImageData(img, 0, 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(offscreen, 0, 0, W, H);
      }
    }
    if (frames % 12 === 0) setFrameCount(frames);
  };

  const loop = (now: number) => {
    if (!running()) return;
    drawFrame();
    fpsFrames++;
    if (!fpsWindowStart) fpsWindowStart = now;
    const elapsed = now - fpsWindowStart;
    if (elapsed >= 1000) {
      setFps(Math.round((fpsFrames * 1000) / elapsed));
      fpsFrames = 0;
      fpsWindowStart = now;
    }
    raf = requestAnimationFrame(loop);
  };

  const stopDemo = () => {
    setRunning(false);
    setFps(0);
    fpsFrames = 0;
    fpsWindowStart = 0;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  const startDemo = () => {
    if (props.reduceMotion) return;
    if (running()) { stopDemo(); return; }
    setRunning(true);
    raf = requestAnimationFrame(loop);
  };

  createEffect(() => {
    if (props.reduceMotion) stopDemo();
  });

  onMount(() => {
    drawStatic();
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (!visible) stopDemo();
    }, { threshold: 0.05 });
    observer.observe(canvas);
    const onVisibility = () => { if (document.hidden) stopDemo(); };
    document.addEventListener('visibilitychange', onVisibility);
    onCleanup(() => {
      stopDemo();
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
    });
  });

  const chooseEffect = (next: Effect) => {
    setEffect(next);
    if (!running()) drawStatic();
  };

  return (
    <section class="stand-card" aria-labelledby="stand-title">
      <h3 id="stand-title">{t(props.lang, 'standSignature')}</h3>
      <div class="stand-grid">
        <div class="demo-wrap">
          <canvas
            ref={canvas}
            width="640"
            height="360"
            role="img"
            aria-label={t(props.lang, 'demoAlt')}
          >
            {t(props.lang, 'demoAlt')}
          </canvas>
          <span class="demo-badge">DEMO · {effect().toUpperCase()}</span>
        </div>
        <div class="stand-controls">
          <h4>{standTitle()}</h4>
          <p class="stand-desc">
            {standSummary()}
          </p>
          <div class="buttons" role="group" aria-label={t(props.lang, 'demoEffect')}>
            <For each={supportedEffects()}>
              {(item) => (
                <button
                  type="button"
                  class="btn"
                  classList={{ on: effect() === item.id }}
                  aria-pressed={effect() === item.id}
                  onClick={() => chooseEffect(item.id as Effect)}
                >
                  {effectLabel(item.id as Effect)}
                </button>
              )}
            </For>
          </div>
          <Show when={effectDescription()}>
            <p class="hint">{effectDescription()}</p>
          </Show>
          <label class="slider-label">
            <span>{t(props.lang, 'demoSpeed')}: {speed().toFixed(2)}×</span>
            <input
              type="range"
              min="0.25"
              max="2"
              step="0.25"
              value={speed()}
              onInput={(e) => { setSpeed(Number(e.currentTarget.value)); if (!running()) drawStatic(); }}
            />
          </label>
          <button
            type="button"
            class="btn primary"
            disabled={props.reduceMotion}
            onClick={startDemo}
          >
            {running() ? t(props.lang, 'demoPause') : t(props.lang, 'demoStart')}
          </button>
          <Show when={props.reduceMotion}>
            <p class="hint">{t(props.lang, 'reduceMotionHint')}</p>
          </Show>
          <p class="stand-alt">{t(props.lang, 'demoAlt')}</p>
          <table class="demo-table">
            <caption>{t(props.lang, 'demoTable')}</caption>
            <thead>
              <tr><th>{t(props.lang, 'demoParam')}</th><th>{t(props.lang, 'demoValue')}</th></tr>
            </thead>
            <tbody>
              <tr><td>{t(props.lang, 'demoEffect')}</td><td>{effectLabel(effect())}</td></tr>
              <tr><td>{t(props.lang, 'demoState')}</td><td>{running() ? t(props.lang, 'demoRunning') : t(props.lang, 'demoPaused')}</td></tr>
              <tr><td>{t(props.lang, 'demoSpeed')}</td><td>{speed().toFixed(2)}×</td></tr>
              <tr><td>{t(props.lang, 'demoFrames')}</td><td>{frameCount()}</td></tr>
              <tr><td>{t(props.lang, 'fps')}</td><td>{fps() || '—'}</td></tr>
            </tbody>
          </table>
          <p class="sr-only" aria-live="polite">
            {running() ? t(props.lang, 'demoStarted') : t(props.lang, 'demoStopped')}; {t(props.lang, 'demoEffect')}: {effectLabel(effect())}.
          </p>
        </div>
      </div>
    </section>
  );
}

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { themeNameList, themes, type ThemeName } from '../theme/themes';
import { DEFAULT_THEME } from '../theme/theme';
import { CATALOG, GROUPS, MAX_SCENES, MIN_SCENES, findEntry, type CatalogEntry, type StoryScene } from './catalog';
import { ADAPTERS, StoryRender, adapterFor, type SceneContent } from './story';
import { STORIES } from './stories';

const STORE = 'story-studio-v3';
const FPS = 30;

type Pace = 'slow' | 'normal' | 'fast';
type Move = 'mix' | 'cut' | 'fade' | 'slide' | 'zoom' | 'wipe';

/** Pace changes three things together: how long a scene stays, how fast the component moves, how fast the voice speaks. */
const PACE: Record<Pace, { label: string; stay: number; speed: number; voice: number }> = {
  slow: { label: 'Slow', stay: 1.35, speed: 0.85, voice: 0.9 },
  normal: { label: 'Normal', stay: 1, speed: 1, voice: 1 },
  fast: { label: 'Fast', stay: 0.75, speed: 1.2, voice: 1.12 },
};
const MOVES: { id: Move; label: string }[] = [
  { id: 'mix', label: 'Mix' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide', label: 'Slide' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'wipe', label: 'Wipe' },
  { id: 'cut', label: 'Cut' },
];
const MIX: Move[] = ['fade', 'slide', 'zoom', 'wipe'];
const MOVE_SECONDS = 0.7;

const emptyScene = (): StoryScene => ({ entryId: null, text: '' });
const fromStory = (n: number): StoryScene[] => STORIES[n].scenes.map((x) => ({ entryId: findEntry(x.id) ? x.id : null, text: x.text, content: x.content }));

interface Saved {
  theme: ThemeName;
  pace: Pace;
  move: Move;
  scenes: StoryScene[];
}
const load = (): Saved => {
  const first = fromStory(0);
  const fresh: Saved = { theme: DEFAULT_THEME as ThemeName, pace: 'normal', move: 'mix', scenes: first };
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return fresh;
    const d = JSON.parse(raw) as Partial<Saved>;
    if (!Array.isArray(d.scenes) || d.scenes.length < MIN_SCENES || d.scenes.length > MAX_SCENES) return fresh;
    return {
      theme: themeNameList.includes(d.theme as ThemeName) ? (d.theme as ThemeName) : fresh.theme,
      pace: d.pace && d.pace in PACE ? d.pace : 'normal',
      move: MOVES.some((m) => m.id === d.move) ? (d.move as Move) : 'mix',
      scenes: d.scenes.map((s) => ({ entryId: findEntry(s.entryId) ? s.entryId : null, text: String(s.text ?? ''), dur: typeof s.dur === 'number' ? s.dur : undefined, content: s.content })),
    };
  } catch {
    return fresh;
  }
};

const readSeconds = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length / 2.5 + 1.2;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const ease = (p: number): number => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

const useChromeTheme = (name: ThemeName): void => {
  useEffect(() => {
    const t = themes[name];
    const c = t.colors;
    const r = document.documentElement;
    const set = (k: string, v: string) => r.style.setProperty(k, v);
    set('--bg', c.background); set('--surface', c.surface); set('--raised', c.surfaceRaised); set('--border', c.border);
    set('--text', c.text); set('--text-muted', c.textMuted); set('--primary', c.primary); set('--secondary', c.secondary);
    set('--on-accent', c.onAccent); set('--muted', c.muted);
    set('--radius', `${t.style.radius}px`); set('--shadow', t.shadows.card);
    r.style.colorScheme = t.mode;
  }, [name]);
};

/** One scene of the running story. */
interface Slot {
  scene: number;
  entry: CatalogEntry;
  /** Set when the component can draw this scene's own content. */
  content?: SceneContent;
  text: string;
  start: number;
  dur: number;
}

const sceneSeconds = (s: StoryScene, e: CatalogEntry, pace: Pace): number => {
  if (typeof s.dur === 'number') return clamp(s.dur, 2, 30);
  const auto = s.text.trim() ? readSeconds(s.text) * PACE[pace].stay : clamp(e.frames / FPS / PACE[pace].speed, 4, 8);
  return clamp(Math.round(auto * 2) / 2, 3, 20);
};

/**
 * The demo frame to show `tau` seconds into a scene.
 * The entrance plays at natural speed, then the component stays put for as long as the scene lasts. A demo's own exit is never
 * played: the transition to the next scene is the exit, so the screen is never empty.
 */
const warp = (e: CatalogEntry, tau: number, speed: number): number => {
  const last = e.frames - 1;
  const nat = Math.floor(tau * FPS * speed);
  return clamp(e.hold ? Math.min(nat, e.hold.hold) : nat, 0, last);
};

/** CSS for a scene layer during a move. `p` runs 0 → 1 over MOVE_SECONDS. */
const layerStyle = (kind: Move, role: 'in' | 'out' | 'solo', p: number): React.CSSProperties => {
  if (role === 'solo' || kind === 'cut') return {};
  const e = ease(p);
  if (role === 'in') {
    if (kind === 'fade') return { opacity: e };
    if (kind === 'slide') return { transform: `translateX(${(1 - e) * 100}%)` };
    if (kind === 'zoom') return { opacity: e, transform: `scale(${0.88 + 0.12 * e})` };
    return { clipPath: `inset(0 ${(1 - e) * 100}% 0 0)` };
  }
  if (kind === 'slide') return { transform: `translateX(${-e * 30}%)`, opacity: 1 - e * 0.5 };
  if (kind === 'zoom') return { opacity: 1 - e, transform: `scale(${1 + 0.1 * e})` };
  return {};
};

/** Length of a story scene in frames: it covers the whole scene, so the highlights can follow the narration. */
const storyFrames = (sl: Slot, speed: number): number => Math.max(30, Math.ceil(sl.dur * FPS * speed));

const SceneLayer: React.FC<{ sl: Slot; themeName: ThemeName; speed: number; frame: number; style: React.CSSProperties; z: number; setRef: (r: PlayerRef | null) => void }> = ({ sl, themeName, speed, frame, style, z, setRef }) => {
  const total = sl.content ? storyFrames(sl, speed) : sl.entry.frames;
  const Comp = (sl.content ? StoryRender : sl.entry.Comp) as unknown as React.ComponentType<Record<string, unknown>>;
  const inputProps: Record<string, unknown> = sl.content ? { theme: themeName, adapter: sl.entry.id, content: sl.content, total } : { theme: themeName };
  return (
  <div className="layer" style={{ ...style, zIndex: z }}>
    <Player
      ref={setRef}
      component={Comp}
      inputProps={inputProps}
      durationInFrames={total}
      compositionWidth={1920}
      compositionHeight={1080}
      fps={FPS}
      initialFrame={frame}
      controls={false}
      acknowledgeRemotionLicense
      style={{ width: '100%', height: '100%' }}
    />
  </div>
  );
};

export const App: React.FC = () => {
  const initial = useMemo(load, []);
  const [themeName, setThemeName] = useState<ThemeName>(initial.theme);
  const [pace, setPace] = useState<Pace>(initial.pace);
  const [move, setMove] = useState<Move>(initial.move);
  const [scenes, setScenes] = useState<StoryScene[]>(initial.scenes);
  const [active, setActive] = useState(0);
  const [picking, setPicking] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  useChromeTheme(themeName);

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ theme: themeName, pace, move, scenes }));
    } catch {
      /* storage unavailable */
    }
  }, [themeName, pace, move, scenes]);

  // The running order: only scenes that have a component.
  const slots = useMemo<Slot[]>(() => {
    let t = 0;
    const out: Slot[] = [];
    scenes.forEach((s, i) => {
      const entry = findEntry(s.entryId);
      if (!entry) return;
      const dur = sceneSeconds(s, entry, pace);
      const content = s.content && adapterFor(entry.id)?.fits(s.content) ? s.content : undefined;
      out.push({ scene: i, entry, content, text: s.text, start: t, dur });
      t += dur;
    });
    return out;
  }, [scenes, pace]);
  const total = slots.length ? slots[slots.length - 1].start + slots[slots.length - 1].dur : 0;

  const timeRef = useRef(0);
  useEffect(() => {
    timeRef.current = time;
  }, [time]);

  // Story clock.
  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = timeRef.current + dt;
      if (t >= total) {
        timeRef.current = total;
        setTime(total);
        setPlaying(false);
        return;
      }
      timeRef.current = t;
      setTime(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, total]);

  const curIdx = slots.length ? Math.max(0, slots.findIndex((sl, k) => time >= sl.start && (k === slots.length - 1 || time < slots[k + 1].start))) : -1;
  const cur = curIdx >= 0 ? slots[curIdx] : undefined;
  const prev = curIdx > 0 ? slots[curIdx - 1] : undefined;
  const kindFor = (i: number): Move => (move === 'mix' ? MIX[(i - 1) % MIX.length] : move);
  const inMove = cur && prev ? clamp((time - cur.start) / MOVE_SECONDS, 0, 1) : 1;
  const moving = !!(cur && prev && inMove < 1 && kindFor(curIdx) !== 'cut');

  // Keep the scene list in step with the story.
  useEffect(() => {
    if (cur && playing) setActive(cur.scene);
  }, [cur, playing]);

  // Drive each player to the frame the clock says.
  const refs = useRef<Record<string, PlayerRef | null>>({});
  const frameOf = (sl: Slot): number => {
    const tau = Math.max(0, time - sl.start);
    const speed = PACE[pace].speed;
    return sl.content ? clamp(Math.floor(tau * FPS * speed), 0, storyFrames(sl, speed) - 1) : warp(sl.entry, tau, speed);
  };
  const refKey = (sl: Slot): string => `${sl.scene}:${sl.entry.id}:${sl.content ? 's' : 'd'}`;
  useEffect(() => {
    const seek = (sl?: Slot) => {
      if (sl) refs.current[refKey(sl)]?.seekTo(frameOf(sl));
    };
    seek(cur);
    if (moving) seek(prev);
  });

  // Narration.
  const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const spoken = useRef(-1);
  useEffect(() => {
    if (!hasSpeech) return;
    if (!playing || !voiceOn || !cur) {
      window.speechSynthesis.cancel();
      spoken.current = -1;
      return;
    }
    if (spoken.current === cur.scene) return;
    spoken.current = cur.scene;
    window.speechSynthesis.cancel();
    if (cur.text.trim()) {
      const u = new SpeechSynthesisUtterance(cur.text);
      u.rate = PACE[pace].voice;
      window.speechSynthesis.speak(u);
    }
  }, [playing, voiceOn, cur, hasSpeech, pace]);
  useEffect(() => () => { if (hasSpeech) window.speechSynthesis.cancel(); }, [hasSpeech]);

  const togglePlay = useCallback(() => {
    if (!slots.length) return;
    if (!playing && time >= total - 0.05) {
      timeRef.current = 0;
      setTime(0);
    }
    spoken.current = -1;
    setPlaying((p) => !p);
  }, [slots.length, playing, time, total]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('textarea, input, select')) return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      if (e.key === 'Escape') setPicking(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay]);

  const seekTo = (t: number) => {
    const v = clamp(t, 0, Math.max(0, total - 0.01));
    timeRef.current = v;
    setTime(v);
    spoken.current = -1;
  };
  const goScene = (i: number) => {
    setActive(i);
    const sl = slots.find((x) => x.scene === i);
    if (sl) seekTo(sl.start);
  };

  const update = (i: number, patch: Partial<StoryScene>) => setScenes((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const addScene = () => setScenes((s) => (s.length < MAX_SCENES ? [...s, emptyScene()] : s));
  const removeScene = (i: number) => setScenes((s) => (s.length > MIN_SCENES ? s.filter((_, k) => k !== i) : s.map((x, k) => (k === i ? emptyScene() : x))));
  const [storyName, setStoryName] = useState<string>(STORIES[0].name);
  const loadStory = (n: number) => {
    setStoryName(STORIES[n].name);
    setScenes(fromStory(n));
    setPlaying(false);
    seekTo(0);
    setActive(0);
  };

  const layers: React.ReactNode[] = [];
  if (cur) {
    if (moving && prev) {
      layers.push(<SceneLayer key={refKey(prev)} sl={prev} themeName={themeName} speed={PACE[pace].speed} frame={frameOf(prev)} style={layerStyle(kindFor(curIdx), 'out', inMove)} z={1} setRef={(r) => { refs.current[refKey(prev)] = r; }} />);
    }
    layers.push(<SceneLayer key={refKey(cur)} sl={cur} themeName={themeName} speed={PACE[pace].speed} frame={frameOf(cur)} style={layerStyle(kindFor(curIdx), moving ? 'in' : 'solo', inMove)} z={2} setRef={(r) => { refs.current[refKey(cur)] = r; }} />);
  }

  return (
    <div className="app">
      <header className="top">
        <b className="logo">Story Studio</b>
        <nav className="seg themes" aria-label="Theme">
          {themeNameList.map((n) => (
            <button key={n} className={n === themeName ? 'on' : ''} onClick={() => setThemeName(n)} title={themes[n].label}>
              <i style={{ background: `linear-gradient(135deg, ${themes[n].colors.primary} 50%, ${themes[n].colors.background} 50%)` }} />
              <span>{themes[n].label}</span>
            </button>
          ))}
        </nav>
        <div className="ctl"><span>Pace</span>
          <div className="seg">{(Object.keys(PACE) as Pace[]).map((k) => <button key={k} className={k === pace ? 'on' : ''} onClick={() => setPace(k)}>{PACE[k].label}</button>)}</div>
        </div>
        <div className="ctl"><span>Transition</span>
          <select value={move} onChange={(e) => setMove(e.target.value as Move)} aria-label="Transition between scenes">
            {MOVES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
          </select>
        </div>
      </header>

      <div className="cols">
        <main className="view">
          <div className="frame">
            {layers}
            {!cur && (
              <div className="empty">
                <p>Choose a component for scene 1 to start.</p>
                <button className="btn primary" onClick={() => setPicking(0)}>Choose component</button>
              </div>
            )}
          </div>

          <div className="bar">
            <button className="play" onClick={togglePlay} disabled={!slots.length} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
            <span className="clock">{clock(time)} / {clock(total)}</span>
            <div className="tl" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seekTo(((e.clientX - r.left) / r.width) * total); }} role="slider" aria-label="Timeline" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(time)} tabIndex={0}>
              {slots.map((sl, k) => (
                <div key={sl.scene} className={`seg-tl ${k === curIdx ? 'on' : ''}`} style={{ width: `${(sl.dur / total) * 100}%` }} title={`${sl.entry.title} · ${sl.dur}s`}>
                  <span>{sl.scene + 1}</span>
                </div>
              ))}
              {total > 0 && <div className="head" style={{ left: `${(time / total) * 100}%` }} />}
            </div>
            {hasSpeech && <button className={`vo ${voiceOn ? 'on' : ''}`} onClick={() => setVoiceOn((v) => !v)} aria-label="Voice" title={voiceOn ? 'Voice on' : 'Voice off'}>{voiceOn ? '🔊' : '🔇'}</button>}
          </div>
          <p className="caption">{cur?.text.trim() || ' '}</p>
        </main>

        <aside className="scenes">
          <div className="scenes-head"><b>Story</b>
            <select value={STORIES.some((s) => s.name === storyName) ? storyName : ''} onChange={(e) => { const n = STORIES.findIndex((s) => s.name === e.target.value); if (n >= 0) loadStory(n); }} aria-label="Sample story">
              {!STORIES.some((s) => s.name === storyName) && <option value="">Your story</option>}
              {STORIES.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
            </select>
          </div>
          <ol>
            {scenes.map((s, i) => {
              const e = findEntry(s.entryId);
              const sl = slots.find((x) => x.scene === i);
              const secs = e ? sceneSeconds(s, e, pace) : 0;
              return (
                <li key={i} className={`scene ${i === active ? 'act' : ''}`}>
                  <div className="row1">
                    <button className="num" onClick={() => goScene(i)} aria-label={`Go to scene ${i + 1}`}>{i + 1}</button>
                    <button className={`pick ${e ? '' : 'empty'}`} onClick={() => { setActive(i); setPicking(i); }}>{e ? e.title : 'Choose component'}</button>
                    {e && (
                      <span className="dur" title="Scene length">
                        <button onClick={() => update(i, { dur: clamp(secs - 0.5, 2, 30) })} aria-label="Shorter">−</button>
                        <b>{secs.toFixed(1)}s</b>
                        <button onClick={() => update(i, { dur: clamp(secs + 0.5, 2, 30) })} aria-label="Longer">+</button>
                      </span>
                    )}
                    <button className="x" onClick={() => removeScene(i)} aria-label={scenes.length > MIN_SCENES ? 'Remove scene' : 'Clear scene'}>×</button>
                  </div>
                  <textarea rows={2} placeholder="Narration" value={s.text} onFocus={() => setActive(i)} onChange={(ev) => update(i, { text: ev.target.value, dur: undefined })} />
                  {sl && typeof s.dur === 'number' && <button className="link small" onClick={() => update(i, { dur: undefined })}>Auto length</button>}
                </li>
              );
            })}
          </ol>
          {scenes.length < MAX_SCENES && <button className="btn add" onClick={addScene}>+ Scene</button>}
        </aside>
      </div>

      {picking !== null && (
        <Picker
          themeName={themeName}
          scene={picking}
          current={scenes[picking]?.entryId ?? null}
          content={scenes[picking]?.content}
          onClose={() => setPicking(null)}
          onUse={(id) => { update(picking, { entryId: id }); setPicking(null); setActive(picking); setPlaying(false); setTimeout(() => { setTime(0); timeRef.current = 0; }, 0); }}
        />
      )}
    </div>
  );
};

/** Choose a component: a searchable list on the left, a live preview on the right. */
const Picker: React.FC<{ themeName: ThemeName; scene: number; current: string | null; content?: SceneContent; onClose: () => void; onUse: (id: string) => void }> = ({ themeName, scene, current, content, onClose, onUse }) => {
  const fitIds = useMemo(() => (content ? ADAPTERS.filter((a) => a.fits(content)).map((a) => a.id) : []), [content]);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(fitIds.length ? 'fit' : 'all');
  const [sel, setSel] = useState<string>(current ?? fitIds[0] ?? 'title-block');
  const q = query.trim().toLowerCase();
  const list = CATALOG.filter((c) => (group === 'fit' ? fitIds.includes(c.id) : group === 'all' || c.groupId === group) && (!q || `${c.id} ${c.meta?.oneLine ?? ''}`.toLowerCase().includes(q)));
  const entry = findEntry(sel) ?? CATALOG[0];
  const showsStory = !!content && fitIds.includes(entry.id);
  const storyAdapter = showsStory ? adapterFor(entry.id) : undefined;
  return (
    <div className="modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-label={`Choose a component for scene ${scene + 1}`}>
        <div className="sheet-l">
          <input autoFocus type="search" placeholder="Search components" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search components" />
          <div className="chips">
            {fitIds.length > 0 && <button className={group === 'fit' ? 'on' : ''} onClick={() => setGroup('fit')}>Fits this scene</button>}
            <button className={group === 'all' ? 'on' : ''} onClick={() => setGroup('all')}>All</button>
            {GROUPS.map((g) => <button key={g.id} className={group === g.id ? 'on' : ''} onClick={() => setGroup(g.id)}>{g.label}</button>)}
          </div>
          <ul>
            {list.map((c) => <li key={c.id}><button className={c.id === sel ? 'on' : ''} onClick={() => setSel(c.id)} onDoubleClick={() => onUse(c.id)} title={c.meta?.oneLine}>{c.title}</button></li>)}
            {list.length === 0 && <li className="none">No match</li>}
          </ul>
        </div>
        <div className="sheet-r">
          <div className="frame small">
            <Player key={`${entry.id}:${themeName}:${showsStory}`} component={(storyAdapter ? StoryRender : entry.Comp) as unknown as React.ComponentType<Record<string, unknown>>} inputProps={storyAdapter ? { theme: themeName, adapter: entry.id, content, total: 300 } : { theme: themeName }} durationInFrames={storyAdapter ? 300 : entry.frames} compositionWidth={1920} compositionHeight={1080} fps={FPS} controls={false} loop autoPlay acknowledgeRemotionLicense style={{ width: '100%', height: '100%' }} />
          </div>
          <div className="sheet-foot">
            <div><b>{entry.title}</b><span>{entry.meta?.oneLine ?? entry.groupLabel}</span></div>
            <div className="btns"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onUse(entry.id)}>Use in scene {scene + 1}</button></div>
          </div>
        </div>
      </div>
    </div>
  );
};

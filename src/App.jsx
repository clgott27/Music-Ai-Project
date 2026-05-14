import { useEffect, useRef, useState, useCallback } from 'react';
import { AudioEngine }       from './audio/AudioEngine.js';
import { ReactivityTracker } from './audio/ReactivityTracker.js';
import { Visual3D }          from './rendering/Visual3D.js';
import { Visual2D }          from './rendering/Visual2D.js';
import { VIBES }             from './data/vibes.js';
import { VibePanel }         from './ui/VibePanel.jsx';
import { ManualPanel }       from './ui/ManualPanel.jsx';
import { ScenePicker, ScenePanel } from './ui/ScenePicker.jsx';
import { DebugPanel }        from './ui/DebugPanel.jsx';

export default function App() {
  const canvas3d = useRef(null);
  const canvas2d = useRef(null);
  const audioRef  = useRef(null);
  const tracker   = useRef(new ReactivityTracker());
  const visual    = useRef(null);
  const rafRef    = useRef(null);
  const lastFrame = useRef(performance.now());
  const fpsRef    = useRef({ f:0, t:performance.now() });

  const [phase,        setPhase]       = useState('landing');
  const [visualMode,   setVisualMode]  = useState('3d');
  const [currentVibe,  setCurrentVibe] = useState('neutral');
  const [pitchLock,    setPitchLock]   = useState(false);
  const [scene,        setScene]       = useState({ '3d':'waves', '2d':'radial' });
  const [trackName,    setTrackName]   = useState('OFFLINE');
  const [isPaused,     setIsPaused]    = useState(false);
  const [ctrlOpen,     setCtrlOpen]    = useState(false);
  const [vibeOpen,     setVibeOpen]    = useState(false);
  const [manualOpen,   setManualOpen]  = useState(false);
  const [sceneOpen,    setSceneOpen]   = useState(false);
  const [liveParams,   setLiveParams]  = useState({ ...VIBES.neutral.audio });
  const [audioState,   setAudioState]  = useState(null);
  const [fps,          setFps]         = useState(0);

  useEffect(() => {
    if (canvas3d.current) visual.current = new Visual3D(canvas3d.current, 'waves');
    return () => { if (visual.current) { visual.current.destroy(); visual.current = null; } };
  }, []);

  useEffect(() => {
    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);
      fpsRef.current.f++;
      const now = performance.now();
      if (now - fpsRef.current.t >= 1000) { setFps(fpsRef.current.f); fpsRef.current = { f:0, t:now }; }
      const dt = Math.min(0.05, (now - lastFrame.current) * 0.001);
      lastFrame.current = now;
      const analyser = audioRef.current?.getAnalyser?.() ?? null;
      tracker.current.update(analyser);
      if (visual.current) visual.current.render(tracker.current, dt, analyser);
      setAudioState({ bass:tracker.current.bass, mid:tracker.current.mid, high:tracker.current.high, beat:tracker.current.beat });
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const dismissLanding = useCallback(() => {
    setPhase('fading');
    setTimeout(() => { setPhase('live'); setTimeout(() => setCtrlOpen(true), 100); }, 1500);
  }, []);

  const handleMic = useCallback(async () => {
    try {
      audioRef.current = new AudioEngine();
      await audioRef.current.initFromMic();
      setTrackName('LIVE MIC');
      dismissLanding();
    } catch { alert('Microphone access denied.'); }
  }, [dismissLanding]);

  const handleFile = useCallback(async (file) => {
    if (!file) return;
    try {
      audioRef.current = new AudioEngine();
      await audioRef.current.initFromFile(file);
      setTrackName(file.name.slice(0, 14).toUpperCase());
      audioRef.current.onEnded = () => setIsPaused(true);
      dismissLanding();
    } catch { alert('Could not decode audio.'); }
  }, [dismissLanding]);

  const handleTogglePlayback = useCallback(() => {
    if (!audioRef.current) return;
    audioRef.current.togglePlayback();
    setIsPaused(p => !p);
  }, []);

  const handleSelectVibe = useCallback((key) => {
    const v = VIBES[key];
    setCurrentVibe(key);
    if (audioRef.current) audioRef.current.applyVibe(key);
    if (visual.current) visual.current.setVibe(v);
    setPitchLock(v.pitchLock);
    setLiveParams({ ...v.audio });
  }, []);

  const handleTogglePitch = useCallback(() => {
    const next = !pitchLock;
    setPitchLock(next);
    if (audioRef.current) audioRef.current.setPitchLock(next);
  }, [pitchLock]);

  const handleResetVibe = useCallback(() => {
    if (audioRef.current) audioRef.current.applyVibe(currentVibe);
    setLiveParams({ ...VIBES[currentVibe].audio });
  }, [currentVibe]);

  const handleParam = useCallback((k, v) => {
    if (audioRef.current) audioRef.current.setParam(k, v);
    setLiveParams(p => ({ ...p, [k]: v }));
  }, []);

  const handleVisualMode = useCallback((mode) => {
    if (mode === visualMode) return;
    if (visual.current) { visual.current.destroy(); visual.current = null; }
    setVisualMode(mode);
    setSceneOpen(false);
    setTimeout(() => {
      const cv = mode === '3d' ? canvas3d.current : canvas2d.current;
      visual.current = mode === '3d' ? new Visual3D(cv, scene['3d']) : new Visual2D(cv, scene['2d']);
      visual.current.setVibe(VIBES[currentVibe]);
    }, 0);
  }, [visualMode, scene, currentVibe]);

  const handleScene = useCallback((id) => {
    setScene(s => ({ ...s, [visualMode]: id }));
    if (visual.current) visual.current.setScene(id);
  }, [visualMode]);

  const vibe = VIBES[currentVibe];

  return (
    <>
      <canvas ref={canvas3d} style={{ ...cvs, display: visualMode==='3d'?'block':'none' }} />
      <canvas ref={canvas2d} style={{ ...cvs, display: visualMode==='2d'?'block':'none' }} />

      {/* Landing */}
      {phase !== 'live' && (
        <div style={{
          position:'fixed', inset:0, display:'flex', flexDirection:'column',
          alignItems:'center', justifyContent:'center',
          background:'linear-gradient(-45deg,#050505,#1a0a1a,#0a1a1a,#050505)',
          backgroundSize:'400% 400%', animation:'gradientBG 15s ease infinite',
          zIndex:100, opacity: phase==='fading'?0:1,
          transition:'opacity 1.5s ease', pointerEvents: phase==='fading'?'none':'all',
        }}>
          <div style={{ fontFamily:'Space Mono,monospace', fontSize:'clamp(24px,4.5vw,64px)', letterSpacing:'0.3em', marginBottom:50, textTransform:'uppercase', fontWeight:700, color:'white', textShadow:'0 0 20px rgba(255,255,255,0.2)' }}>
            Synesthesia
          </div>
          <div style={{ display:'flex', gap:40, flexWrap:'wrap', justifyContent:'center', padding:'0 20px' }}>
            <LandingCard icon="🎙️" label="Microphone"   onClick={handleMic} />
            <label style={{ cursor:'pointer' }}>
              <LandingCard icon="🎵" label="Upload Track" />
              <input type="file" accept="audio/*" style={{ display:'none' }} onChange={e=>handleFile(e.target.files[0])} />
            </label>
          </div>
          <p style={{ marginTop:40, fontFamily:'Space Mono', fontSize:10, color:'#444', letterSpacing:'0.2em' }}>
            PRESS D FOR DEBUG PANEL
          </p>
        </div>
      )}

      {/* Controller bar */}
      {phase === 'live' && (
        <div style={{
          position:'fixed', bottom:40, left:'50%', transform:'translateX(-50%)',
          background:'rgba(10,10,10,0.9)', border:'1px solid var(--border)', borderRadius:50,
          display:'flex', alignItems:'center',
          padding: ctrlOpen?'10px 20px':0,
          gap: ctrlOpen?12:0,
          transition:'all 0.6s cubic-bezier(0.19,1,0.22,1)',
          width: ctrlOpen?'min(720px,92vw)':60, height:60, overflow:'hidden',
          justifyContent:'center', zIndex:50, backdropFilter:'blur(20px)',
        }}>
          <div onClick={()=>setCtrlOpen(o=>!o)} style={{
            width:20, height:20, background:'var(--accent)', borderRadius:'50%',
            cursor:'pointer', boxShadow:'0 0 20px var(--accent)', flexShrink:0,
          }}/>

          {ctrlOpen && <>
            <span style={{ fontFamily:'Space Mono', fontSize:10, color:'#888', whiteSpace:'nowrap', maxWidth:110, overflow:'hidden', textOverflow:'ellipsis', flexShrink:0 }}>
              {trackName}
            </span>

            <div style={{ display:'flex', border:'1px solid var(--border)', borderRadius:20, overflow:'hidden', flexShrink:0 }}>
              {['2d','3d'].map(m=>(
                <button key={m} onClick={()=>handleVisualMode(m)} style={{
                  background: visualMode===m?'var(--accent)':'transparent',
                  border:'none', color: visualMode===m?'#000':'#888',
                  padding:'8px 12px', cursor:'pointer', fontFamily:'Space Mono',
                  fontSize:10, letterSpacing:1, textTransform:'uppercase',
                }}>{m.toUpperCase()}</button>
              ))}
            </div>

            {/* Scene button — opens panel */}
            <button onClick={()=>setSceneOpen(o=>!o)} style={{
              background: sceneOpen?'rgba(0,242,254,0.1)':'transparent',
              border:`1px solid ${sceneOpen?'var(--accent)':'var(--border)'}`,
              color: sceneOpen?'var(--accent)':'#ccc',
              padding:'8px 14px', borderRadius:20, fontFamily:'Space Mono',
              fontSize:10, letterSpacing:1, textTransform:'uppercase',
              cursor:'pointer', display:'flex', alignItems:'center', gap:6,
              whiteSpace:'nowrap', flexShrink:0, transition:'all 0.2s',
            }}>
              <ScenePicker visualMode={visualMode} currentScene={scene[visualMode]} />
              <span style={{ fontSize:8, opacity:0.6 }}>{sceneOpen?'▼':'▲'}</span>
            </button>

            <span style={{ fontFamily:'Space Mono', fontSize:10, color:'var(--accent)', letterSpacing:2, textTransform:'uppercase', whiteSpace:'nowrap', flexShrink:0 }}>
              {vibe.emoji} {vibe.label.toUpperCase()}
            </span>

            <Btn onClick={()=>{ setManualOpen(o=>!o); setVibeOpen(false); setSceneOpen(false); }}>⚙</Btn>
            <Btn onClick={()=>{ setVibeOpen(o=>!o); setManualOpen(false); setSceneOpen(false); }}>✦</Btn>
            <Btn primary onClick={handleTogglePlayback}>{isPaused?'▶':'❚❚'}</Btn>
          </>}
        </div>
      )}

      {/* Scene panel */}
      {sceneOpen && (
        <ScenePanel
          visualMode={visualMode}
          currentScene={scene[visualMode]}
          onSelectScene={handleScene}
          onClose={()=>setSceneOpen(false)}
        />
      )}

      {/* Vibe panel */}
      {vibeOpen && (
        <VibePanel currentVibe={currentVibe} pitchLock={pitchLock}
          onSelectVibe={handleSelectVibe} onTogglePitch={handleTogglePitch}
          onClose={()=>setVibeOpen(false)} />
      )}

      {/* Manual panel */}
      {manualOpen && (
        <ManualPanel live={liveParams} onParam={handleParam}
          onReset={handleResetVibe} onClose={()=>setManualOpen(false)} />
      )}

      <DebugPanel audioState={audioState} fps={fps} />
    </>
  );
}

function Btn({ onClick, primary, children }) {
  return (
    <button onClick={onClick} style={{
      background: primary?'white':'transparent',
      border:`1px solid ${primary?'white':'var(--border)'}`,
      color: primary?'black':'white',
      cursor:'pointer', width:36, height:36, borderRadius:'50%',
      fontSize:14, fontWeight:700, display:'flex', alignItems:'center',
      justifyContent:'center', flexShrink:0,
    }}>{children}</button>
  );
}

function LandingCard({ icon, label, onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <div onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)} style={{
      width:220, height:140, borderRadius:12, display:'flex', flexDirection:'column',
      alignItems:'center', justifyContent:'center', cursor:'pointer',
      background:'linear-gradient(135deg,#e0e0e0 0%,#fff 50%,#d1d1d1 100%)',
      boxShadow: hov?'0 20px 40px rgba(0,242,254,0.3)':'0 10px 30px rgba(0,0,0,0.5)',
      color:'#333', fontFamily:'Space Mono,monospace', fontWeight:700,
      fontSize:'0.9rem', textTransform:'uppercase', letterSpacing:2,
      transform: hov?'translateY(-10px) scale(1.05)':'none',
      transition:'all 0.4s cubic-bezier(0.175,0.885,0.32,1.275)',
      userSelect:'none',
    }}>
      <span style={{ fontSize:'2.5rem', marginBottom:10 }}>{icon}</span>
      {label}
    </div>
  );
}

const cvs = { position:'fixed', inset:0, width:'100vw', height:'100vh', zIndex:1 };
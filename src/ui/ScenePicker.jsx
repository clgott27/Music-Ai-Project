import { SCENES_3D, SCENES_2D } from '../data/scenes.js';

export function ScenePicker({ visualMode, currentScene }) {
  const scenes  = visualMode === '3d' ? SCENES_3D : SCENES_2D;
  const current = scenes.find(s => s.id === currentScene) || scenes[0];
  return (
    <span style={{ fontFamily: 'Space Mono', fontSize: 10, color: '#ccc', whiteSpace: 'nowrap', flexShrink: 0 }}>
      {current.emoji} {current.name}
    </span>
  );
}

export function ScenePanel({ visualMode, currentScene, onSelectScene, onClose }) {
  const scenes = visualMode === '3d' ? SCENES_3D : SCENES_2D;
  return (
    <div style={{
      position: 'fixed', top: 30, left: '50%', transform: 'translateX(-50%)',
      width: 320, background: 'rgba(10,10,10,0.94)',
      border: '1px solid #222', borderRadius: 16, padding: 22,
      zIndex: 9999, backdropFilter: 'blur(20px)',
    }}>
      <button onClick={onClose} style={{
        position: 'absolute', top: 14, right: 14,
        background: 'transparent', border: 'none', color: '#666',
        cursor: 'pointer', fontSize: 20, lineHeight: 1,
      }}>×</button>

      <div style={{
        fontFamily: 'Space Mono', fontSize: 11, letterSpacing: 3,
        textTransform: 'uppercase', color: '#888', marginBottom: 14,
      }}>
        Scene <span style={{ color: 'var(--accent)' }}>{visualMode.toUpperCase()}</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {scenes.map(s => (
          <div
            key={s.id}
            onClick={() => { onSelectScene(s.id); onClose(); }}
            style={{
              padding: '12px 16px',
              border: `1px solid ${s.id === currentScene ? 'var(--accent)' : '#222'}`,
              borderRadius: 8, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 14,
              background: s.id === currentScene ? 'rgba(0,242,254,0.08)' : 'rgba(255,255,255,0.02)',
              color: s.id === currentScene ? 'var(--accent)' : 'white',
              transition: 'all 0.2s',
              fontFamily: 'DM Sans, sans-serif', fontSize: 14,
            }}
            onMouseEnter={e => { if (s.id !== currentScene) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
            onMouseLeave={e => { if (s.id !== currentScene) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
          >
            <span style={{ fontSize: 20 }}>{s.emoji}</span>
            <span>{s.name}</span>
            {s.id === currentScene && <span style={{ marginLeft: 'auto', fontSize: 10 }}>●</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
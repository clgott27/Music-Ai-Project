import { VIBES } from '../data/vibes.js';

export function VibePanel({ currentVibe, pitchLock, onSelectVibe, onTogglePitch, onClose }) {
  const v = VIBES[currentVibe];
  return (
    <div style={panel}>
      <button onClick={onClose} style={closeBtn}>×</button>
      <div style={heading}>Vibe <span style={{ color: 'var(--accent)' }}>Transform</span></div>

      <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:16 }}>
        {Object.entries(VIBES).map(([key, vibe]) => (
          <div key={key} onClick={() => onSelectVibe(key)} style={{
            padding:'11px 14px', border:`1px solid ${key===currentVibe?'var(--accent)':'var(--border)'}`,
            borderRadius:8, cursor:'pointer', display:'flex', alignItems:'center', gap:12,
            background: key===currentVibe?'rgba(0,242,254,0.08)':'rgba(255,255,255,0.02)',
            color: key===currentVibe?'var(--accent)':'white', transition:'all 0.2s',
            fontFamily:'DM Sans,sans-serif', fontSize:13,
          }}>
            <span style={{ fontSize:18 }}>{vibe.emoji}</span>
            <div>
              <div>{vibe.label}</div>
              <div style={{ fontSize:9, color:'#666', fontFamily:'Space Mono', letterSpacing:1, textTransform:'uppercase' }}>{vibe.sub}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding:'12px 14px', border:'1px solid var(--border)', borderRadius:8, background:'rgba(0,0,0,0.3)' }}>
        <div style={{ fontFamily:'Space Mono', fontSize:8, color:'var(--accent)', letterSpacing:1, textTransform:'uppercase', marginBottom:8 }}>
          ◆ Recommended: {v?.pitchLock ? 'preserve pitch' : 'let pitch drop/rise'}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
          <span style={{ fontFamily:'Space Mono', fontSize:10, color:'#aaa', flex:1, letterSpacing:1, textTransform:'uppercase' }}>Preserve pitch</span>
          <div onClick={onTogglePitch} style={{
            width:32, height:18, borderRadius:10, cursor:'pointer',
            background: pitchLock?'var(--accent)':'#222', position:'relative', transition:'background 0.2s',
          }}>
            <div style={{
              position:'absolute', width:14, height:14, background: pitchLock?'#000':'white',
              borderRadius:'50%', top:2, left: pitchLock?16:2, transition:'left 0.2s',
            }}/>
          </div>
        </div>
        <div style={{ fontFamily:'DM Sans', fontSize:11, color:'#888', lineHeight:1.5, fontWeight:300 }}>{v?.pitchReason}</div>
      </div>
    </div>
  );
}

const panel = {
  position:'fixed', top:30, right:30, width:340,
  background:'var(--panel)', border:'1px solid var(--border)',
  borderRadius:16, padding:22, zIndex:60, backdropFilter:'blur(20px)',
  maxHeight:'calc(100vh - 60px)', overflowY:'auto',
};
const heading = { fontFamily:'Space Mono', fontSize:11, letterSpacing:3, textTransform:'uppercase', color:'#888', marginBottom:14 };
const closeBtn = { position:'absolute', top:14, right:14, background:'transparent', border:'none', color:'#666', cursor:'pointer', fontSize:20, lineHeight:1 };

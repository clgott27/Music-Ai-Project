import { useEffect, useState } from 'react';

export function DebugPanel({ audioState, fps }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const fn = e => { if (e.key==='d'||e.key==='D') setVisible(v=>!v); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, []);
  if (!visible) return null;
  const s = audioState || {};
  const pct = v => v!=null?(v*100).toFixed(1)+'%':'—';
  return (
    <div style={{
      position:'fixed', top:20, right:20, zIndex:999,
      background:'rgba(0,0,0,0.85)', border:'1px solid #333', borderRadius:8,
      padding:'12px 16px', fontFamily:'Space Mono', fontSize:10,
      color:'var(--accent)', lineHeight:1.8, minWidth:200, backdropFilter:'blur(10px)',
    }}>
      <div style={{ color:'white', marginBottom:6, fontSize:11 }}>DEBUG [D]</div>
      <div>FPS: {fps}</div>
      <div>────────────</div>
      <div>Bass:   {pct(s.bass)}</div>
      <div>Mid:    {pct(s.mid)}</div>
      <div>High:   {pct(s.high)}</div>
      <div>Beat:   {pct(s.beat)}</div>
    </div>
  );
}

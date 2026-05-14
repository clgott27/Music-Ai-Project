const SLIDERS = [
  { section: 'Tempo' },
  { key:'tempo',       label:'Playback speed', min:0.5,  max:1.5,   step:0.01,  fmt: v=>`${Math.round(v*100)}%` },
  { section: 'Filters' },
  { key:'highpass',    label:'Highpass',       min:20,   max:500,   step:5,     fmt: v=>v>=1000?`${(v/1000).toFixed(1)} kHz`:`${v} Hz` },
  { key:'lowpass',     label:'Lowpass',        min:500,  max:20000, step:100,   fmt: v=>v>=1000?`${(v/1000).toFixed(1)} kHz`:`${v} Hz` },
  { section: 'EQ' },
  { key:'bassGain',    label:'Bass',           min:-12,  max:12,    step:0.5,   fmt: v=>`${v>0?'+':''}${v} dB` },
  { key:'midGain',     label:'Mid',            min:-12,  max:12,    step:0.5,   fmt: v=>`${v>0?'+':''}${v} dB` },
  { key:'highGain',    label:'Treble',         min:-12,  max:12,    step:0.5,   fmt: v=>`${v>0?'+':''}${v} dB` },
  { section: 'Effects' },
  { key:'reverbWet',   label:'Reverb',         min:0,    max:1,     step:0.01,  fmt: v=>`${Math.round(v*100)}%` },
  { key:'distortion',  label:'Distortion',     min:0,    max:1,     step:0.01,  fmt: v=>`${Math.round(v*100)}%` },
  { key:'vinyl',       label:'Vinyl crackle',  min:0,    max:0.3,   step:0.005, fmt: v=>`${Math.round((v/0.3)*100)}%` },
  { key:'compression', label:'Compression',    min:0,    max:1,     step:0.01,  fmt: v=>`${Math.round(v*100)}%` },
];

export function ManualPanel({ live, onParam, onReset, onClose }) {
  return (
    <div style={panel}>
      <button onClick={onClose} style={closeBtn}>×</button>
      <div style={heading}>Manual <span style={{ color:'var(--accent)' }}>Controls</span></div>

      {SLIDERS.map((s, i) => s.section ? (
        <div key={i} style={divider}>{s.section}</div>
      ) : (
        <div key={s.key} style={{ marginBottom:14 }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6, fontFamily:'Space Mono', fontSize:10, letterSpacing:1, textTransform:'uppercase' }}>
            <span style={{ color:'#aaa' }}>{s.label}</span>
            <span style={{ color:'var(--accent)', fontVariantNumeric:'tabular-nums' }}>{s.fmt(live?.[s.key]??0)}</span>
          </div>
          <input type="range" min={s.min} max={s.max} step={s.step} value={live?.[s.key]??0}
            onChange={e => onParam(s.key, parseFloat(e.target.value))} style={{ width:'100%' }} />
        </div>
      ))}

      <button onClick={onReset} style={resetBtn}>Reset to vibe default</button>
    </div>
  );
}

const panel = {
  position:'fixed', top:30, left:30, width:320,
  background:'var(--panel)', border:'1px solid var(--border)',
  borderRadius:16, padding:22, zIndex:60, backdropFilter:'blur(20px)',
  maxHeight:'calc(100vh - 60px)', overflowY:'auto',
};
const heading = { fontFamily:'Space Mono', fontSize:11, letterSpacing:3, textTransform:'uppercase', color:'#888', marginBottom:14 };
const closeBtn = { position:'absolute', top:14, right:14, background:'transparent', border:'none', color:'#666', cursor:'pointer', fontSize:20, lineHeight:1 };
const divider = { fontFamily:'Space Mono', fontSize:9, letterSpacing:2, color:'#555', textTransform:'uppercase', margin:'16px 0 10px', paddingTop:12, borderTop:'1px solid var(--border)' };
const resetBtn = { width:'100%', padding:10, marginTop:10, background:'transparent', border:'1px solid var(--border)', color:'#888', borderRadius:8, fontFamily:'Space Mono', fontSize:10, letterSpacing:2, textTransform:'uppercase', cursor:'pointer' };

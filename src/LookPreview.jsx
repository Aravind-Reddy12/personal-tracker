// Temporary: lets Aravind see all four looks without editing any data. Nothing here is saved.
// To remove it, delete this file and every line that mentions `preview` in App, Today and Goals.

const LOOKS = [['calm', 'Ordinary'], ['mind', 'High mind'], ['body', 'Low body'], ['both', 'Both']];

/** The bar on Today while a preview is on. */
export function PreviewBar({ preview, setPreview }) {
  if (!preview) return null;
  return (
    <div className="card stack" style={{ gap: 8, padding: 12 }}>
      <div className="between" style={{ alignItems: 'center' }}>
        <p className="lbl">Preview only, your scores don't change</p>
        <button type="button" className="link" onClick={() => setPreview(null)}>Done</button>
      </div>
      <div className="grid4" style={{ gap: 6 }}>
        {LOOKS.map(([v, l]) => <button key={v} type="button" className={`seg${preview === v ? ' on' : ''}`} aria-pressed={preview === v} onClick={() => setPreview(v)}>{l}</button>)}
      </div>
    </div>
  );
}

/** The button in Settings that starts a preview and goes to Today, where the bar is. */
export function PreviewButton({ setPreview }) {
  return <button type="button" className="btn ghost" onClick={() => { setPreview('mind'); window.location.hash = '#/'; }}>Preview the four looks</button>;
}

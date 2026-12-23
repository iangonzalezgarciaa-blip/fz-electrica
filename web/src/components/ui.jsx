export function Card({ title, children, open = true }) {
  return (
    <details className="card" open={open}>
      <summary>{title}</summary>
      <div className="card-body">{children}</div>
    </details>
  );
}

export function Field({ label, wide, children }) {
  return (
    <label className={wide ? "field wide" : "field"}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Switch({ label, checked, onChange }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <i />
      <span>{label}</span>
    </label>
  );
}

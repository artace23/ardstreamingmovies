export type DetailRow = { label: string; value: string | null | undefined };

export default function DetailsList({ rows, title = 'Details' }: { rows: DetailRow[]; title?: string }) {
  const visible = rows.filter(r => r.value);
  if (visible.length === 0) return null;
  return (
    <aside className="details-panel" aria-label={title}>
      <h2>{title}</h2>
      <dl>
        {visible.map(row => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

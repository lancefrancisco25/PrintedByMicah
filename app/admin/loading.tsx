export default function AdminLoading() {
  return (
    <div className="container page-section" style={{ display: 'grid', gap: 24 }}>
      <div className="skeleton" style={{ height: 48, width: 280 }} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="skeleton" style={{ height: 128 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 260 }} />
    </div>
  );
}

export default function CataloguesLoading() {
  return (
    <div className="container page-section" style={{ display: 'grid', gap: 24 }}>
      <div className="skeleton" style={{ height: 60, width: 320, maxWidth: '100%' }} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
        }}
      >
        {Array.from({ length: 8 }).map((_, idx) => (
          <div key={idx} className="skeleton" style={{ height: 260 }} />
        ))}
      </div>
    </div>
  );
}

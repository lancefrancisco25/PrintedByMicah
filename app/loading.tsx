export default function RootLoading() {
  return (
    <div className="container page-section" style={{ display: 'grid', gap: 24 }}>
      <div className="skeleton" style={{ height: 40, width: 256, borderRadius: 9999 }} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 24,
        }}
      >
        <div className="skeleton" style={{ height: 240 }} />
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    </div>
  );
}

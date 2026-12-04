export default function OrdersLoading() {
  return (
    <div className="container-md page-section" style={{ display: 'grid', gap: 24 }}>
      <div className="skeleton" style={{ height: 40, width: 240 }} />
      {Array.from({ length: 2 }).map((_, idx) => (
        <div key={idx} className="skeleton" style={{ height: 220 }} />
      ))}
    </div>
  );
}

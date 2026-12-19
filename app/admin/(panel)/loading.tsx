export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="a-skeleton mb-3 h-8 w-56" />
      <div className="a-skeleton mb-7 h-4 w-96 max-w-full" />
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className="a-skeleton mb-3 h-16" />)}
    </div>
  );
}

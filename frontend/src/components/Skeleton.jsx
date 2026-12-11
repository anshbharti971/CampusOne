export default function Skeleton({ rows = 5 }) {
  return <div>{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton" />)}</div>;
}

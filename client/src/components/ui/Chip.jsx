export default function Chip({ selected, children, ...rest }) {
  return (
    <button type="button" className="chip" aria-pressed={selected} {...rest}>
      {children}
    </button>
  );
}

import { useEffect, useRef } from "react";

// Modal built on the native <dialog>: focus trap, Escape and backdrop come
// from the browser. `onClose` runs for Escape and the backdrop click.
export default function Dialog({ title, onClose, children, labelledBy }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="dialog__body">
        <h2 id={labelledBy} className="dialog__title">
          {title}
        </h2>
        {children}
      </div>
    </dialog>
  );
}

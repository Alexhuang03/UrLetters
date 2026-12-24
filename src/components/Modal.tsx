import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

export function Modal({
  label,
  className,
  onClose,
  children,
}: {
  label: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} className={className} aria-label={label} onClose={onClose}>
      <button type="button" className="modal-close" onClick={() => ref.current?.close()}>
        Fermer
      </button>
      {children}
    </dialog>
  );
}

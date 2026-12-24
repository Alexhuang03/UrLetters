import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useStrings } from "../i18n/index.ts";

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
  const t = useStrings();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog ref={ref} className={className} aria-label={label} onClose={onClose}>
      <button type="button" className="modal-close" aria-label={t.common.close} onClick={() => ref.current?.close()}>
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="m1 1 8 8M9 1 1 9" />
        </svg>
      </button>
      {children}
    </dialog>
  );
}

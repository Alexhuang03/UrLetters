import { useRef, useState } from "react";

export const letterUrl = (token: string) => `${location.origin}/l/${token}`;

export function LinkField({ link, describedBy }: { link: string; describedBy?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus("Lien copié.");
    } catch {
      input.current?.select();
      setStatus("Copie automatique impossible : le lien est sélectionné, copiez-le.");
    }
  }

  return (
    <div className="link-field">
      <input
        ref={input}
        readOnly
        value={link}
        aria-label="Lien de la lettre"
        aria-describedby={describedBy}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" aria-describedby={describedBy} onClick={copy}>
        Copier le lien
      </button>
      <p role="status" className="hint">
        {status}
      </p>
    </div>
  );
}

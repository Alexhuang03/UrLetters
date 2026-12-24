import { useRef, useState } from "react";
import { useStrings } from "../i18n/index.ts";

export const letterUrl = (token: string) => `${location.origin}/l/${token}`;

export function LinkField({ link, describedBy }: { link: string; describedBy?: string }) {
  const t = useStrings();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setStatus(t.share.copied);
    } catch {
      input.current?.select();
      setStatus(t.share.copyFailed);
    }
  }

  return (
    <div className="link-field">
      <input
        ref={input}
        readOnly
        value={link}
        aria-label={t.share.link}
        aria-describedby={describedBy}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button type="button" aria-describedby={describedBy} onClick={copy}>
        {t.share.copy}
      </button>
      <p role="status" className="hint">
        {status}
      </p>
    </div>
  );
}

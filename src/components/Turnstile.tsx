import { useEffect, useRef } from "react";
import { LOCALES, useLang } from "../i18n/index.ts";

// Cloudflare Turnstile, explicit rendering. Needs the CSP the server sends when keys are set.
const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

type Api = {
  render: (box: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Api;
  }
}

let script: Promise<Api> | undefined;

// loaded once, on first use; a failed load can be tried again
const load = () =>
  (script ??= new Promise<Api>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = SRC;
    tag.onload = () => resolve(window.turnstile!);
    tag.onerror = () => {
      tag.remove();
      script = undefined;
      reject(new Error("turnstile"));
    };
    document.head.append(tag);
  }));

// a token works once: give the widget a new key to get another
export function Turnstile({
  siteKey,
  onToken,
  onFail,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  onFail: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const lang = useLang();

  useEffect(() => {
    let id: string | undefined;
    let gone = false;
    load().then((api) => {
      if (gone) return;
      id = api.render(box.current!, {
        sitekey: siteKey,
        language: LOCALES[lang],
        theme: "light",
        // "flexible" is at least 300px wide
        size: window.innerWidth < 360 ? "compact" : "flexible",
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": onFail,
      });
    }, onFail);
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
      onToken("");
    };
  }, [siteKey, lang]);

  return <div ref={box} />;
}

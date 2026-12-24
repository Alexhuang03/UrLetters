import { useSyncExternalStore } from "react";
import type { ComponentProps } from "react";

export function navigate(to: string) {
  history.pushState(null, "", to);
  dispatchEvent(new PopStateEvent("popstate"));
  scrollTo(0, 0);
}

const subscribe = (change: () => void) => {
  addEventListener("popstate", change);
  return () => removeEventListener("popstate", change);
};

export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);

export function Link({ to, ...props }: { to: string } & ComponentProps<"a">) {
  const path = usePath();
  return (
    <a
      {...props}
      href={to}
      aria-current={path === to ? "page" : undefined}
      onClick={(e) => {
        // let the browser handle "open in new tab" and the like
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
    />
  );
}

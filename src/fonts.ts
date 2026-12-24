import type { Look } from "../shared/api.ts";

// Latin, then Chinese. A font is fetched only when a letter uses it, and of the Chinese ones
// only the slices that hold its characters. styles.css falls back on the fonts of the device
const FILES: Record<Look["font"], () => Promise<unknown>[]> = {
  book: () => [import("@fontsource-variable/gelasio/index.css"), import("@fontsource-variable/noto-serif-sc/index.css")],
  hand: () => [import("@fontsource/patrick-hand/400.css"), import("./marks.css"), import("@fontsource/lxgw-wenkai-tc/400.css")],
  script: () => [import("@fontsource-variable/dancing-script/index.css"), import("@fontsource/zhi-mang-xing/400.css")],
  type: () => [import("@fontsource/courier-prime/400.css"), import("./marks.css"), import("@fontsource/zcool-xiaowei/400.css")],
  round: () => [import("@fontsource-variable/nunito/index.css"), import("@fontsource/zcool-kuaile/400.css")],
  modern: () => [import("@fontsource-variable/noto-sans-sc/index.css")],
};

export const loadFont = (font: Look["font"]) => void Promise.allSettled(FILES[font]());

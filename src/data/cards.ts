import type { Lang } from "../../shared/api.ts";
import type { Effect } from "../components/Effects.tsx";

// one text for every language, or one per language
export type Text = string | Record<Lang, string>;
export const say = (text: Text, lang: Lang) => (typeof text === "string" ? text : text[lang]);

// paper-cut cover. scene: seen through the window, back to front, 4:5.
// front: lies over the frame, 5:7 like the card, transparent around. mat: colour of the frame
type Relief = { mat: string; scene: string[]; front: string[] };
// named in src/i18n, shown in the order in which they first appear below
export type Theme = "everyday" | "christmas" | "newyear" | "lunar" | "birthday" | "love" | "wedding" | "birth" | "halloween";
type Drawing = { id: string; theme?: Theme; effect?: Effect; src: string; relief?: Relief; title: Text; alt: Text };

// layers written by tools/art/covers.mjs, which prints these numbers of layers
const painted = (id: string, mat: string, scene: number, front: number): Relief => {
  const files = Array.from({ length: scene + front }, (_, i) => `/art/relief/${id}-${i + 1}.webp`);
  return { mat, scene: files.slice(0, scene), front: files.slice(scene) };
};

// To add a drawing or a photo: drop the file in public/art/ (portrait, about 4:5),
// then add an entry here with a unique id and src "/art/<file>". title: "Mon chat" is enough.
// "theme" (everyday if absent) files it on the home and writing pages. "effect" is the animation, optional.
// "relief" is optional: without it, the picture itself sits behind the frame.
// Each drawing is also a card cover. Sent letters keep its id: do not rename or reuse one.
const DRAWINGS: Drawing[] = [
  {
    id: "collines",
    effect: "butterflies",
    src: "/art/collines.webp",
    relief: painted("collines", "#f3e9d4", 4, 2),
    title: { fr: "Collines au matin", en: "Morning hills", zh: "清晨的山丘" },
    alt: {
      fr: "Un soleil d'été sur un village, une rivière et des coquelicots, peint par touches",
      en: "A summer sun over a village, a river and poppies, painted in loose strokes",
      zh: "夏日阳光照着村庄、小河与罂粟花，以松散笔触绘成",
    },
  },
  {
    id: "fenetre",
    effect: "stars",
    src: "/art/fenetre.webp",
    relief: painted("fenetre", "#d9a98f", 3, 2),
    title: { fr: "La fenêtre", en: "The window", zh: "窗" },
    alt: {
      fr: "Un chat endormi devant une fenêtre ouverte sur la nuit, dessiné à l'encre",
      en: "A cat asleep by a window at night, drawn in ink",
      zh: "夜晚窗前熟睡的猫，钢笔画",
    },
  },
  {
    id: "bouquet",
    effect: "petals",
    src: "/art/bouquet.webp",
    relief: painted("bouquet", "#dde6d0", 3, 2),
    title: { fr: "Bouquet", en: "Bouquet", zh: "花束" },
    alt: {
      fr: "Un vase de porcelaine bleue garni de roses et de fleurs des champs, peint à l'huile",
      en: "A blue porcelain vase of roses and wild flowers, painted in oil",
      zh: "青花瓷瓶里的玫瑰与野花，油画",
    },
  },
  {
    id: "phare",
    effect: "gulls",
    src: "/art/phare.webp",
    relief: painted("phare", "#c6d5df", 3, 2),
    title: { fr: "Le phare", en: "The lighthouse", zh: "灯塔" },
    alt: {
      fr: "Un phare rayé de rouge éclaire la mer au coucher du soleil",
      en: "A red-striped lighthouse shining over the sea at sunset",
      zh: "日落时分照亮海面的红白条纹灯塔",
    },
  },
  {
    id: "bateau",
    effect: "bubbles",
    src: "/art/bateau.webp",
    relief: painted("bateau", "#d3e6e2", 3, 2),
    title: { fr: "Bateau en papier", en: "Paper boat", zh: "纸船" },
    alt: {
      fr: "Un bateau en papier entre de grandes vagues, avec des carpes, à l'aquarelle",
      en: "A paper boat among tall waves, with koi carp, in watercolour",
      zh: "大浪间的纸船与锦鲤，水彩画",
    },
  },
  {
    id: "noel",
    theme: "christmas",
    effect: "snow",
    src: "/art/noel.webp",
    relief: painted("noel", "#f3ead9", 4, 3),
    title: { fr: "Village sous la neige", en: "Snowy village", zh: "雪中村庄" },
    alt: {
      fr: "Un village enneigé au pied des montagnes, sous une guirlande de sapin",
      en: "A snowy village below the mountains, under a fir garland",
      zh: "群山脚下的雪村，上方是冷杉花环",
    },
  },
  {
    id: "couronne",
    theme: "christmas",
    effect: "snow",
    src: "/art/couronne.webp",
    relief: painted("couronne", "#7f2329", 3, 2),
    title: { fr: "Couronne de Noël", en: "Christmas wreath", zh: "圣诞花环" },
    alt: {
      fr: "Un cerf dans la neige, entouré d'une couronne de sapin, peint à l'huile",
      en: "A stag in the snow inside a fir wreath, painted in oil",
      zh: "雪中的雄鹿，环绕着冷杉花环，油画",
    },
  },
  {
    id: "nouvel-an",
    theme: "newyear",
    effect: "fireworks",
    src: "/art/nouvel-an.webp",
    relief: painted("nouvel-an", "#1f2a4a", 3, 2),
    title: { fr: "Bonne année", en: "Happy New Year", zh: "新年快乐" },
    alt: {
      fr: "Deux coupes trinquent devant une ville la nuit",
      en: "Two glasses clinking in front of a city at night",
      zh: "夜色城市前两只碰杯的酒杯",
    },
  },
  {
    id: "minuit",
    theme: "newyear",
    effect: "confetti",
    src: "/art/minuit.webp",
    relief: painted("minuit", "#eadfc8", 3, 2),
    title: { fr: "Minuit", en: "Midnight", zh: "午夜" },
    alt: {
      fr: "Une montre dorée juste avant minuit, au-dessus des toits, dessinée à l'encre",
      en: "A golden watch just before midnight above the rooftops, drawn in ink",
      zh: "屋顶上方即将指向午夜的金色怀表，钢笔画",
    },
  },
  {
    id: "lanternes",
    theme: "lunar",
    effect: "embers",
    src: "/art/lanternes.webp",
    relief: painted("lanternes", "#96221f", 3, 2),
    title: { fr: "Lanternes rouges", en: "Red lanterns", zh: "红灯笼" },
    alt: {
      fr: "Des lanternes rouges et une pagode sous la pleine lune",
      en: "Red lanterns and a pagoda under the full moon",
      zh: "满月下的红灯笼与宝塔",
    },
  },
  {
    id: "prunier",
    theme: "lunar",
    effect: "petals",
    src: "/art/prunier.webp",
    relief: painted("prunier", "#f0e3d0", 3, 2),
    title: { fr: "Prunier en fleurs", en: "Plum blossom", zh: "梅花" },
    alt: {
      fr: "Une branche de prunier en fleurs, un soleil rouge et des montagnes, à l'aquarelle",
      en: "A plum branch in bloom, a red sun and mountains, in watercolour",
      zh: "盛开的梅枝、红日与群山，水彩画",
    },
  },
  {
    id: "anniversaire",
    theme: "birthday",
    effect: "confetti",
    src: "/art/anniversaire.webp",
    relief: painted("anniversaire", "#f9dccf", 3, 2),
    title: { fr: "Gâteau d'anniversaire", en: "Birthday cake", zh: "生日蛋糕" },
    alt: {
      fr: "Un gâteau à trois étages avec trois bougies, des fanions et des cadeaux",
      en: "A three-tier cake with three candles, bunting and gifts",
      zh: "插着三支蜡烛的三层蛋糕、彩旗和礼物",
    },
  },
  {
    id: "ballons",
    theme: "birthday",
    effect: "confetti",
    src: "/art/ballons.webp",
    relief: painted("ballons", "#cfe4ec", 3, 2),
    title: { fr: "Ballons", en: "Balloons", zh: "气球" },
    alt: {
      fr: "Une montgolfière et des ballons colorés au-dessus d'une prairie",
      en: "A hot-air balloon and colourful balloons over a meadow",
      zh: "草地上空的热气球与彩色气球",
    },
  },
  {
    id: "coeurs",
    theme: "love",
    effect: "hearts",
    src: "/art/coeurs.webp",
    relief: painted("coeurs", "#f2c9c9", 3, 2),
    title: { fr: "Mot doux", en: "Love note", zh: "情书" },
    alt: {
      fr: "Une enveloppe ouverte sur une lettre ornée d'un cœur, entourée de roses",
      en: "An open envelope with a letter bearing a heart, surrounded by roses",
      zh: "玫瑰环绕着打开的信封，信上画着爱心",
    },
  },
  {
    id: "roses",
    theme: "love",
    effect: "petals",
    src: "/art/roses.webp",
    relief: painted("roses", "#f5ebe0", 3, 2),
    title: { fr: "Roses", en: "Roses", zh: "玫瑰" },
    alt: {
      fr: "Un cœur de roses devant deux cygnes sur un lac, peint à l'huile",
      en: "A heart of roses before two swans on a lake, painted in oil",
      zh: "玫瑰爱心后，两只天鹅浮在湖面，油画",
    },
  },
  {
    id: "mariage",
    theme: "wedding",
    effect: "petals",
    src: "/art/mariage.webp",
    relief: painted("mariage", "#f4efe4", 3, 2),
    title: { fr: "Arche fleurie", en: "Flower arch", zh: "花拱门" },
    alt: {
      fr: "Une arche de roses devant un château et deux alliances",
      en: "An arch of roses before a castle, and two wedding rings",
      zh: "城堡前的玫瑰拱门与两枚婚戒",
    },
  },
  {
    id: "colombes",
    theme: "wedding",
    effect: "hearts",
    src: "/art/colombes.webp",
    relief: painted("colombes", "#d3deec", 3, 2),
    title: { fr: "Colombes", en: "Doves", zh: "白鸽" },
    alt: {
      fr: "Deux colombes tiennent un ruban et deux alliances, à l'aquarelle",
      en: "Two doves holding a ribbon with two wedding rings, in watercolour",
      zh: "两只白鸽衔着系有婚戒的丝带，水彩画",
    },
  },
  {
    id: "naissance",
    theme: "birth",
    effect: "stars",
    src: "/art/naissance.webp",
    relief: painted("naissance", "#cfddee", 3, 2),
    title: { fr: "Douce nuit", en: "Sweet dreams", zh: "甜梦" },
    alt: {
      fr: "Un lapin endormi sur la lune, parmi les nuages et les étoiles",
      en: "A rabbit asleep on the moon among clouds and stars",
      zh: "云朵与星星间，小兔睡在月亮上",
    },
  },
  {
    id: "ourson",
    theme: "birth",
    effect: "stars",
    src: "/art/ourson.webp",
    relief: painted("ourson", "#f1e2cb", 3, 2),
    title: { fr: "Ourson", en: "Teddy bear", zh: "小熊" },
    alt: {
      fr: "Un ourson assis devant un arc-en-ciel, avec des cubes et un petit train",
      en: "A teddy bear sitting in front of a rainbow, with blocks and a toy train",
      zh: "坐在彩虹前的小熊，旁边有积木和小火车",
    },
  },
  {
    id: "halloween",
    theme: "halloween",
    effect: "bats",
    src: "/art/halloween.webp",
    relief: painted("halloween", "#2f2447", 3, 2),
    title: { fr: "Maison hantée", en: "Haunted house", zh: "鬼屋" },
    alt: {
      fr: "Un manoir hanté sous la lune, avec des citrouilles et des araignées, dessiné à l'encre",
      en: "A haunted manor under the moon, with pumpkins and spiders, drawn in ink",
      zh: "月光下的鬼屋、南瓜和蜘蛛，钢笔画",
    },
  },
  {
    id: "citrouille",
    theme: "halloween",
    effect: "embers",
    src: "/art/citrouille.webp",
    relief: painted("citrouille", "#f0d9ae", 3, 2),
    title: { fr: "Citrouille", en: "Jack-o'-lantern", zh: "南瓜灯" },
    alt: {
      fr: "Une citrouille souriante et un renard devant une grange, peints à l'huile",
      en: "A grinning pumpkin and a fox in front of a barn, painted in oil",
      zh: "谷仓前咧嘴笑的南瓜与狐狸，油画",
    },
  },
];

export const DEFAULT_COVER = DRAWINGS[0]?.id ?? "";

export const drawings = (lang: Lang) =>
  DRAWINGS.map(({ id, theme = "everyday", effect, src, relief, title, alt }) => ({
    id,
    theme,
    effect,
    src,
    relief,
    title: say(title, lang),
    alt: say(alt, lang),
  }));

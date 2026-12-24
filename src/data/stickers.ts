import type { Lang } from "../../shared/api.ts";
import { say } from "./cards.ts";
import type { Text, Theme } from "./cards.ts";

// five per theme, painted by tools/art/stickers.mjs in public/art/stickers/<id>.webp.
// sent letters keep these ids: do not rename or reuse one
const STICKERS: Record<Theme, Record<string, Text>> = {
  everyday: {
    cat: { fr: "Chat", en: "Cat", zh: "小猫" },
    butterfly: { fr: "Papillon", en: "Butterfly", zh: "蝴蝶" },
    daisy: { fr: "Marguerite", en: "Daisy", zh: "雏菊" },
    boat: { fr: "Bateau en papier", en: "Paper boat", zh: "纸船" },
    koi: { fr: "Carpe", en: "Koi carp", zh: "锦鲤" },
  },
  christmas: {
    tree: { fr: "Sapin", en: "Fir tree", zh: "圣诞树" },
    bauble: { fr: "Boule de Noël", en: "Bauble", zh: "圣诞球" },
    gift: { fr: "Cadeau", en: "Gift", zh: "礼物" },
    stag: { fr: "Cerf", en: "Stag", zh: "雄鹿" },
    flake: { fr: "Flocon", en: "Snowflake", zh: "雪花" },
  },
  newyear: {
    flute: { fr: "Coupe", en: "Champagne glass", zh: "香槟杯" },
    firework: { fr: "Feu d'artifice", en: "Firework", zh: "烟花" },
    clock: { fr: "Horloge", en: "Clock", zh: "时钟" },
    hat: { fr: "Chapeau de fête", en: "Party hat", zh: "派对帽" },
    star: { fr: "Étoile", en: "Star", zh: "星星" },
  },
  lunar: {
    lantern: { fr: "Lanterne", en: "Lantern", zh: "灯笼" },
    hongbao: { fr: "Enveloppe rouge", en: "Red envelope", zh: "红包" },
    plum: { fr: "Fleurs de prunier", en: "Plum blossom", zh: "梅花" },
    crane: { fr: "Grue", en: "Crane", zh: "仙鹤" },
    pagoda: { fr: "Pagode", en: "Pagoda", zh: "宝塔" },
  },
  birthday: {
    cupcake: { fr: "Petit gâteau", en: "Cupcake", zh: "纸杯蛋糕" },
    balloon: { fr: "Ballon", en: "Balloon", zh: "气球" },
    candle: { fr: "Bougie", en: "Candle", zh: "蜡烛" },
    aerostat: { fr: "Montgolfière", en: "Hot-air balloon", zh: "热气球" },
    macaron: { fr: "Macaron", en: "Macaron", zh: "马卡龙" },
  },
  love: {
    heart: { fr: "Cœur", en: "Heart", zh: "爱心" },
    rose: { fr: "Rose", en: "Rose", zh: "玫瑰" },
    envelope: { fr: "Mot doux", en: "Love note", zh: "情书" },
    swan: { fr: "Cygne", en: "Swan", zh: "天鹅" },
    goldheart: { fr: "Cœur doré", en: "Golden heart", zh: "金色爱心" },
  },
  wedding: {
    rings: { fr: "Alliances", en: "Wedding rings", zh: "婚戒" },
    dove: { fr: "Colombe", en: "Dove", zh: "白鸽" },
    posy: { fr: "Bouquet", en: "Bouquet", zh: "花束" },
    bow: { fr: "Ruban", en: "Ribbon", zh: "丝带" },
    castle: { fr: "Château", en: "Castle", zh: "城堡" },
  },
  birth: {
    teddy: { fr: "Ourson", en: "Teddy bear", zh: "小熊" },
    bunny: { fr: "Lapin", en: "Bunny", zh: "小兔" },
    moon: { fr: "Lune endormie", en: "Sleepy moon", zh: "睡月亮" },
    block: { fr: "Cube", en: "Toy block", zh: "积木" },
    train: { fr: "Petit train", en: "Toy train", zh: "小火车" },
  },
  halloween: {
    pumpkin: { fr: "Citrouille", en: "Pumpkin", zh: "南瓜" },
    bat: { fr: "Chauve-souris", en: "Bat", zh: "蝙蝠" },
    witch: { fr: "Chapeau de sorcière", en: "Witch's hat", zh: "女巫帽" },
    spider: { fr: "Araignée", en: "Spider", zh: "蜘蛛" },
    fox: { fr: "Renard", en: "Fox", zh: "狐狸" },
  },
};

const ALL: Record<string, Text> = Object.assign({}, ...Object.values(STICKERS));

export const stickersOf = (theme: Theme) => Object.keys(STICKERS[theme]);
// undefined for an unknown id: it is then not drawn
export const stickerName = (id: string, lang: Lang) => (Object.hasOwn(ALL, id) ? say(ALL[id]!, lang) : undefined);
export const stickerSrc = (id: string) => `/art/stickers/${id}.webp`;

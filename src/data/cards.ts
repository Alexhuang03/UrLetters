import type { CardItem } from "../components/CardSwap.tsx";

// To add a drawing or a photo: drop the file in public/art/ (portrait, about 4:5),
// then add an entry to `drawings` with a unique id and src "/art/<file>".
// Each drawing is also a card cover. Sent letters keep its id: do not rename or reuse one.
export const drawings: Extract<CardItem, { kind: "image" }>[] = [
  { kind: "image", id: "collines", title: "Collines au matin", src: "/art/collines.svg", alt: "Un soleil orange se lève sur des collines vertes" },
  { kind: "image", id: "fenetre", title: "La fenêtre", src: "/art/fenetre.svg", alt: "Une fenêtre ouverte sur la nuit, avec un croissant de lune et une plante" },
  { kind: "image", id: "bouquet", title: "Bouquet", src: "/art/bouquet.svg", alt: "Un vase bleu garni de trois fleurs" },
  { kind: "image", id: "phare", title: "Le phare", src: "/art/phare.svg", alt: "Un phare rayé de rouge au bord de la mer, au crépuscule" },
  { kind: "image", id: "bateau", title: "Bateau en papier", src: "/art/bateau.svg", alt: "Un bateau en papier qui flotte sur des vagues" },
];

export const findDrawing = (id?: string) => drawings.find((d) => d.id === id);

// To add a sample letter: add an entry with a unique id. "\n" starts a new line.
export const sampleLetters: CardItem[] = [
  {
    kind: "letter",
    id: "merci",
    cover: "bouquet",
    title: "Merci",
    body: "Chère amie,\n\nJe voulais simplement te dire merci. Pour le café partagé, pour l'écoute, pour ta patience les jours où je n'en avais plus.\n\nOn ne le dit jamais assez, alors je l'écris.",
    signature: "Avec toute mon affection",
  },
  {
    kind: "letter",
    id: "anniversaire",
    cover: "bateau",
    title: "Joyeux anniversaire",
    body: "Mon cher frère,\n\nEncore une bougie ! Je n'ai pas oublié, même à distance.\n\nJe te souhaite une année pleine de projets, de bons repas et de grasses matinées. On fête ça dès mon retour.",
    signature: "Ta sœur",
  },
  {
    kind: "letter",
    id: "nouvelles",
    cover: "phare",
    title: "Des nouvelles d'ici",
    body: "Bonjour à tous,\n\nIci les matins sont frais et le marché sent le pain chaud. J'ai trouvé un banc au bord de l'eau, c'est là que je dessine.\n\nVous me manquez. Écrivez-moi vite.",
    signature: "Camille",
  },
];

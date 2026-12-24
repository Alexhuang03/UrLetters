# UrLetters

Un site pour exposer des dessins et des photos, écrire des lettres et les partager par un lien secret.

- Pour écrire, on choisit un dessin comme couverture, on ouvre la carte et on écrit directement sur la page.

- Visiter le site et lire une lettre reçue ne demande aucun compte.
- Le compte (e-mail et mot de passe) n'est demandé qu'au moment d'envoyer une lettre.
- Toute personne qui possède le lien peut lire la lettre. L'auteur peut la supprimer depuis « Mes lettres ».
- Dans « Mes lettres », « Mon compte » permet de changer le mot de passe (les autres appareils sont déconnectés) et de supprimer le compte avec toutes ses lettres.

## Organisation

```
src/                  interface React (Vite)
  components/         CardSwap (+ CSS), carte 3D de la lettre, dialogues
  pages/              accueil, écriture, mes lettres, lecture
  data/cards.ts       vos dessins et lettres d'exemple
  styles.css          jetons de design et styles du site
server/               serveur Node sans dépendance (API, sessions, SQLite, fichiers statiques)
shared/api.ts         contrat entre l'interface et le serveur
public/art/           vos images
data/                 base SQLite, créée au démarrage, jamais versionnée
```

## Ajouter vos dessins et vos lettres

Déposez l'image dans `public/art/` (format portrait, environ 4:5), puis ajoutez une entrée dans `src/data/cards.ts`. Chaque dessin de `drawings` devient aussi une couverture de carte ; les lettres envoyées gardent son identifiant, ne le renommez pas. Une image absente ou cassée affiche « Image indisponible ». Relancez `npm run build` après chaque ajout.

Tout ce qui est dans `public/` et `src/data/` est **public**. Une lettre privée s'écrit depuis la page « Écrire », pas dans ce fichier.

## Composant CardSwap

Code : [`src/components/CardSwap.tsx`](src/components/CardSwap.tsx) et [`CardSwap.css`](src/components/CardSwap.css). Source : [Bencho Card swap](https://bencho.dev/blocks/card-swap), licence MIT ([bencho.dev/licence](https://bencho.dev/licence)).

```tsx
import { CardSwap, type CardItem } from "./components/CardSwap.tsx";

const cards: CardItem[] = [
  { kind: "image", id: "chat", title: "Mon chat", src: "/art/chat.jpg", alt: "Un chat endormi" },
  { kind: "letter", id: "merci", title: "Merci", body: "Chère amie,\n\nMerci pour tout.", signature: "Camille" },
];

export function Exemple() {
  return <CardSwap cards={cards} label="Mes créations" onOpen={(card) => console.log(card.id)} />;
}
```

Options : `auto` (défilement automatique, désactivé par défaut) et `every` (secondes entre deux cartes).

### Jetons de design

| Jeton du composant | Jeton du site | Rôle |
| --- | --- | --- |
| `--fill-slab` | `--surface` | cadre de la carte et étiquette |
| `--fill-on` | `--ink` | texte et liseré |
| police | `--font-ui` | police d'interface |

La correspondance est déclarée sur `.csw` uniquement. `--t` reste fourni carte par carte par la position dans la pile. Le composant n'utilise aucun jeton `-rgb`.

### Adaptations par rapport à l'original

- Les cartes arrivent par la prop `cards` (image ou lettre). Le commentaire qui portait sur les images d'exemple d'origine a disparu avec elles ; les autres sont conservés.
- Au-delà de quatre cartes, les suivantes attendent, masquées, à la dernière position.
- Boutons « Carte suivante » et « Ouvrir » pour le clavier et les lecteurs d'écran.
- Bloc réduit sur les écrans étroits, animation coupée si le système demande moins de mouvement.

## Développer

Node 24 ou plus récent.

```
npm ci
npm run dev:api     # terminal 1 : API sur le port 8787
npm run dev         # terminal 2 : interface sur le port 5173
```

Vérifications : `npm test` et `npm run build`.

## Mettre en ligne (votre serveur derrière Cloudflare)

```
npm ci
npm run build
TRUST_CF=1 npm start
```

Sous PowerShell : `$env:TRUST_CF='1'; npm start`.

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | adresse d'écoute |
| `PORT` | `8787` | port |
| `DB_PATH` | `data/urletters.db` | base de données, à placer hors du dossier du code et à sauvegarder |
| `TRUST_CF` | vide | `1` pour lire l'adresse du visiteur dans l'en-tête de Cloudflare |
| `DEV` | vide | ne jamais l'activer en production |

Le serveur doit tourner en continu (service systemd, Docker, pm2…). L'application ne se déploie pas telle quelle sur Cloudflare Pages ou Workers.

Le plus simple et le plus sûr est un Cloudflare Tunnel vers le serveur local :

```
cloudflared tunnel login
cloudflared tunnel create urletters
cloudflared tunnel route dns urletters lettres.example.com
cloudflared tunnel --url http://127.0.0.1:8787 run urletters
```

À régler dans Cloudflare :

- `TRUST_CF=1` avec le tunnel. Sans lui, tous les visiteurs partagent la même limite de tentatives. Avec lui, le serveur ne doit pas être joignable directement, sinon l'en-tête se falsifie.
- Activer « Always Use HTTPS » et ajouter une règle de limitation sur `/api/login` et `/api/signup`.
- Désactiver Rocket Loader, l'obfuscation des e-mails et Web Analytics.
- Aucune règle « Cache Everything » sur `/api/`.

Sans tunnel : n'autoriser que les adresses de Cloudflare sur le pare-feu, utiliser SSL « Full (strict) » (jamais « Flexible »), et transmettre l'en-tête `Host` d'origine. Dans tous les cas, ne pas journaliser les chemins `/l/…` et `/api/letters/…`, qui contiennent les liens secrets.

## Limites connues

- Aucune vérification d'adresse e-mail : n'importe qui peut inscrire l'adresse d'un autre.
- Aucune réinitialisation d'un mot de passe oublié.
- Un compte supprimé reste présent dans vos sauvegardes de la base tant qu'elles existent.
- L'inscription révèle si une adresse possède déjà un compte.
- La limite de connexion porte sur l'adresse IP, pas sur le compte.
- Lettres et e-mails ne sont pas chiffrés dans la base.
- Aucune modération, et aucun plafond global de stockage (200 lettres par compte).

## Crédits

Présentation en profondeur inspirée de l'esprit de [3d-card-master](https://github.com/dongliang1993/3d-card-master), sous licence non commerciale : aucun code ni image n'en a été repris. Les illustrations de `public/art/` sont des exemples à remplacer par les vôtres.

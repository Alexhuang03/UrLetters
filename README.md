# UrLetters

Un site pour exposer des dessins et des photos, écrire des lettres et les partager par un lien secret.

- Pour écrire, on choisit une carte sur l'accueil (on fait défiler la galerie, ou un thème amène à la bonne carte), on appuie sur « Écrire une lettre avec ce dessin », puis on écrit directement dans la carte.
- Carte ouverte, la fenêtre « Personnaliser » règle la police (latine et chinoise), la couleur du texte et la feuille, et propose des autocollants assortis au thème, à glisser sur la page. Le destinataire voit la lettre ainsi décorée.

- Visiter le site et lire une lettre reçue ne demande aucun compte.
- Le compte (e-mail et mot de passe) n'est demandé qu'au moment d'envoyer une lettre. L'adresse se confirme par un code à 6 chiffres reçu par e-mail (message toujours en anglais, texte dans `server/mail.ts`).
- Couvertures en relief façon papier découpé, classées par thème (Noël, Nouvel An, Nouvel An lunaire, anniversaire, amour, mariage, naissance, Halloween), avec une animation que chacun peut arrêter. Cinq techniques de peinture : encre, huile, impressionniste, paysage romantique, aquarelle.
- Interface en français, anglais et chinois : la langue du navigateur est choisie par défaut, les boutons en haut de page permettent d'en changer.
- Toute personne qui possède le lien peut lire la lettre. L'auteur peut la supprimer depuis « Mes lettres ».
- Dans « Mes lettres », « Mon compte » permet de changer le mot de passe (les autres appareils sont déconnectés) et de supprimer le compte avec toutes ses lettres.

## Organisation

```
src/                  interface React (Vite)
  components/         galerie (CircularGallery), thèmes, carte 3D de la lettre, ouverture (Opening), animations (Effects), dialogues
  pages/              accueil, écriture, mes lettres, lecture
  data/cards.ts       vos dessins
  data/stickers.ts    les autocollants de chaque thème
  data/legal.ts       votre identité, à remplir avant la mise en ligne
  fonts.ts            polices des lettres, chargées à la demande
  i18n/               textes de l'interface (fr, en, zh) et politique de confidentialité
  styles.css          jetons de design et styles du site
server/               serveur Node sans dépendance (API, sessions, SQLite, fichiers statiques)
shared/api.ts         contrat entre l'interface et le serveur
public/art/           vos images ; relief/ contient les couches des couvertures, stickers/ les autocollants
tools/art/            dessins des couvertures, des autocollants et des ouvertures, atelier de peinture (facultatif)
data/                 base SQLite, créée au démarrage, jamais versionnée
```

## Ajouter vos dessins

Déposez l'image dans `public/art/` (format portrait, environ 4:5), puis ajoutez une entrée dans `src/data/cards.ts`. Chaque dessin de `DRAWINGS` devient aussi une couverture de carte ; les lettres envoyées gardent son identifiant, ne le renommez pas. Une image absente ou cassée affiche « Image indisponible ». Relancez `npm run build` après chaque ajout.

Un titre s'écrit en une seule langue ou dans les trois :

```ts
{ id: "chat", src: "/art/chat.jpg", title: "Mimi", alt: { fr: "Un chat endormi", en: "A sleeping cat", zh: "一只熟睡的猫" } },
```

### Relief, thème et animation

Trois champs facultatifs par dessin :

| Champ | Rôle |
| --- | --- |
| `theme` | rubrique de l'accueil et de la page d'écriture : `everyday` (par défaut), `christmas`, `newyear`, `lunar`, `birthday`, `love`, `wedding`, `birth`, `halloween` |
| `effect` | animation : `snow`, `stars`, `embers`, `fireworks`, `bats`, `gulls`, `butterflies`, `bubbles`, `confetti`, `petals`, `hearts` |
| `relief` | couches de l'effet 3D |

Sans `relief`, l'image entière apparaît derrière le cadre, en légère profondeur : rien d'autre à préparer pour une photo. Pour un vrai relief, exportez votre dessin en plusieurs images (SVG, PNG ou WebP transparent) :

- `scene` : ce qu'on voit par la fenêtre, du fond vers l'avant, format 4:5. Prolongez le dessin jusqu'aux bords, ils bougent.
- `front` : ce qui dépasse sur le cadre, format 5:7 comme la carte, fond transparent. La fenêtre occupe la carte de 11 % à 89 % en largeur et de 9 % à 84 % en hauteur.
- `mat` : la couleur du cadre.

L'image `src` reste nécessaire : elle sert aux vignettes, à l'accueil, et de secours si une couche manque. Pour un nouveau thème, ajoutez son nom au type `Theme` de `src/data/cards.ts`, sa traduction dans `src/i18n/` et ses autocollants dans `src/data/stickers.ts`.

Tout ce qui est dans `public/` et `src/data/` est **public**. Une lettre privée s'écrit depuis le site, pas dans ces fichiers.

### Refaire les couvertures fournies

```sh
node tools/art/covers.mjs            # toutes
node tools/art/covers.mjs noel phare # seulement celles-ci
```

Le script dessine chaque couverture, la fait repeindre par Edge ou Chrome sans fenêtre (`tools/art/brush.js`), puis écrit les fichiers de `public/art/` et `src/frame.svg`. La technique de chaque couverture se choisit dans la table `STYLE` de `covers.mjs` : `ink`, `oil`, `impression`, `romantic` ou `watercolour`. Si le nombre de couches change, reportez-le dans `src/data/cards.ts`.

## Personnalisation des lettres

Les identifiants autorisés (`FONTS`, `INKS`, `PAPERS`, `OPENINGS`) sont dans `shared/api.ts` : le serveur refuse tout le reste. Leur apparence est dans `src/styles.css`, leur nom dans `src/i18n/`. Les lettres envoyées gardent ces identifiants : ne les renommez pas.

- **Polices** : elles sont servies par votre site, jamais par un autre, donc la lettre a le même aspect sur tous les appareils. Ce sont des polices libres (licence OFL) des paquets [Fontsource](https://fontsource.org), chargées par `src/fonts.ts` et choisies dans `src/styles.css` : Gelasio et Noto Serif SC, Patrick Hand et LXGW WenKai, Dancing Script et Zhi Mang Xing, Courier Prime et ZCOOL XiaoWei, Nunito et ZCOOL KuaiLe, Noto Sans SC. Un lecteur ne télécharge que la police de sa lettre et, pour le chinois, que les morceaux utiles. Leurs licences sont publiées avec le site, dans `fonts.LICENSE.txt`.
- **Couleurs** : chaque encre a une version claire (`--chalk`) pour la feuille « Nuit étoilée ».
- **Autocollants** : 12 au plus par page, à gauche et à droite, à déplacer et à agrandir. Sur la page écrite, ils passent sous le texte pour ne jamais cacher un mot. Pour en ajouter un, déposez une image carrée dans `public/art/stickers/<id>.webp` et nommez-la dans `src/data/stickers.ts`. Ceux fournis se refont avec `node tools/art/stickers.mjs`.
- **Photos** : 6 au plus par lettre, sur la page de gauche seulement, car le texte serait illisible par-dessus. Le navigateur les réduit avant l'envoi (200 Ko au plus chacune) et retire les informations cachées du fichier (lieu, date, appareil). Une image à fond transparent est collée telle quelle, une autre reçoit un bord blanc. Code : `src/photo.ts`. Les limites sont dans `LIMITS` (`shared/api.ts`).
- **Ouverture** : ce que le destinataire ouvre pour faire sortir la carte (enveloppe, cadeau, boîte aux lettres, rideaux, bouteille à la mer, ou aucune). Un premier clic fait sortir la carte, un second l'ouvre. Code : `src/components/Opening.tsx`, mouvements : `Opening.css`. Les dessins de `public/art/openings/` se refont avec `node tools/art/openings.mjs`. Une lettre envoyée avant ce choix arrive dans une enveloppe. Si l'appareil demande moins d'animations, la carte apparaît tout de suite.

## Galerie de l'accueil

Code : [`src/components/CircularGallery.tsx`](src/components/CircularGallery.tsx). Source : [React Bits, Circular Gallery](https://reactbits.dev/components/circular-gallery), © 2026 David Haz, licence MIT + Commons Clause ([texte](src/components/CircularGallery.LICENSE.md)) : utilisable dans un site, même commercial, mais pas à revendre ni à redistribuer comme composant.

Les réglages se changent dans `src/pages/Home.tsx` : `bend` (0 = droite, plus = arc), `itemSize`, `gap`, `wave` (ondulation pendant le défilement), `fadeEdges`, `shadow`, `scrollSpeed`, `autoScroll`, `snap`.

Différences avec l'original, listées en tête du fichier : aucune police ni image chargée depuis un autre site, `current` choisit la carte du milieu, un clic laisse la page ouvrir la carte animée, et une simple rangée d'images remplace la galerie si le navigateur n'a pas WebGL.

Les boutons de thème sont dans `src/components/Themes.tsx` (particules lancées au clic, table `THROWN`) ; le mouvement de chaque image est dans `src/styles.css`, section « themes ».

## Développer

Node 24 ou plus récent.

```
npm ci
npm run dev:api     # terminal 1 : API sur le port 8787
npm run dev         # terminal 2 : interface sur le port 5173
```

Sans clé Brevo, le code de vérification s'affiche dans le terminal de l'API.

Vérifications : `npm test` et `npm run build`.

## Mettre en ligne (votre serveur derrière Cloudflare)

1. Remplissez `src/data/legal.ts` : votre nom, un e-mail de contact, votre hébergeur. Tant qu'un champ est vide, la page de confidentialité l'affiche en rouge.
2. Turnstile (anti-robot) : dans le tableau de bord Cloudflare, créez un widget pour votre domaine et notez la clé de site et la clé secrète.
3. Brevo (e-mails) : créez un compte, faites vérifier l'adresse d'expédition (ou, mieux, votre domaine), puis créez une clé API.
4. Sur le serveur, créez un fichier `.env` à la racine du projet. Il est ignoré par git : ne le publiez jamais.

```
TRUST_CF=1
TURNSTILE_SITE_KEY=...
TURNSTILE_SECRET_KEY=...
BREVO_API_KEY=...
MAIL_FROM=lettres@example.com
```

5. Lancez :

```
npm ci
npm run build
npm start
```

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | adresse d'écoute |
| `PORT` | `8787` | port |
| `DB_PATH` | `data/urletters.db` | base de données, photos comprises (jusqu'à 40 Mo par compte), à placer hors du dossier du code et à sauvegarder |
| `TRUST_CF` | vide | `1` pour lire l'adresse du visiteur dans l'en-tête de Cloudflare |
| `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | vide | anti-robot à l'inscription ; sans elles, il est désactivé |
| `BREVO_API_KEY`, `MAIL_FROM` | vide | envoi du code de vérification ; sans elles, les adresses ne sont pas vérifiées |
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

Une lettre avec six photos pèse jusqu'à 1,7 Mo. Si un serveur nginx est placé devant l'application, ajoutez-y `client_max_body_size 2m;` (sa limite d'origine est de 1 Mo).

Sans tunnel : n'autoriser que les adresses de Cloudflare sur le pare-feu, utiliser SSL « Full (strict) » (jamais « Flexible »), et transmettre l'en-tête `Host` d'origine. Dans tous les cas, ne pas journaliser les chemins `/l/…` et `/api/letters/…`, qui contiennent les liens secrets.

## Données personnelles (RGPD)

La page `/confidentialite` tient lieu de politique de confidentialité et de mentions légales, dans les trois langues. L'inscription exige de l'accepter ; la version et la date sont enregistrées avec le compte.

- Le texte est dans `src/i18n/privacy.ts`. Il décrit ce que fait réellement ce code : si vous ajoutez une mesure d'audience, un autre service ou un autre usage des adresses, modifiez-le et changez `PRIVACY_VERSION` dans `shared/api.ts`.
- Il suppose Turnstile et Brevo activés, et des sauvegardes remplacées régulièrement.
- Restent à votre charge : le registre des traitements, les contrats de sous-traitance de Brevo, de Cloudflare et de votre hébergeur, la réponse aux demandes (un mois) et aux signalements.
- Ce texte est un point de départ, pas un avis juridique. La CNIL propose des modèles gratuits.

## Limites connues

- Aucune réinitialisation d'un mot de passe oublié.
- Un compte supprimé reste présent dans vos sauvegardes de la base tant qu'elles existent.
- L'inscription révèle si une adresse possède déjà un compte.
- Quelqu'un peut inscrire l'adresse d'un autre : elle reçoit un code, six par jour au plus. Le vrai propriétaire peut s'inscrire quand même, le compte non confirmé est alors remplacé.
- Le site envoie 250 codes par jour au plus (`MAILS_PER_DAY` dans `server/app.ts`) : à accorder au quota de votre offre Brevo. Au-delà, plus personne ne peut confirmer d'adresse avant le lendemain.
- Un compte jamais confirmé est effacé après environ 24 heures. Ceux créés avant l'activation de Brevo sont gardés, et doivent confirmer leur adresse avant d'envoyer une nouvelle lettre.
- La limite de connexion porte sur l'adresse IP, pas sur le compte.
- Lettres et e-mails ne sont pas chiffrés dans la base.
- Aucune modération, et aucun plafond global de stockage (200 lettres par compte).

## Crédits

Présentation en profondeur inspirée de l'esprit de [3d-card-master](https://github.com/dongliang1993/3d-card-master), sous licence non commerciale : aucun code ni image n'en a été repris. Les illustrations de `public/art/`, relief compris, ont été dessinées pour ce site.

## Licence

© 2026 Alex Huang, tous droits réservés. Vous pouvez lire ce code, mais pas le copier, le modifier, le publier ni le réutiliser sans l'accord écrit de l'auteur : voir [LICENSE](LICENSE). La galerie, les polices et les paquets npm gardent leur propre licence.

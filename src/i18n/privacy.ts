import type { Lang } from "../../shared/api.ts";
import type { legal } from "../data/legal.ts";

// Changing what this page says means changing PRIVACY_VERSION in shared/api.ts,
// and keeping it true to what server/ really does.
type Section = { title: string; text?: string[]; list?: [term: string, detail: string][] };
type Policy = {
  title: string;
  version: (date: string) => string;
  incomplete: string;
  missing: string;
  sections: (l: typeof legal) => Section[];
};

export const privacy: Record<Lang, Policy> = {
  fr: {
    title: "Confidentialité et mentions légales",
    version: (date) => `Version du ${date}`,
    incomplete: "Cette page est incomplète : l'éditeur du site doit encore renseigner son identité, son contact et son hébergeur.",
    missing: "[à compléter]",
    sections: (l) => [
      {
        title: "Qui est responsable de vos données",
        text: [`Le responsable du traitement est ${l.publisher}. Pour toute question ou demande : ${l.contact}.`],
      },
      {
        title: "Ce que devient votre adresse e-mail",
        text: [
          "Elle sert à vous connecter et à vous envoyer un code de vérification. Rien d'autre : pas de lettre d'information, pas de publicité, pas de revente, et elle n'est jamais montrée aux personnes qui lisent vos lettres.",
        ],
      },
      {
        title: "Les données que nous utilisons",
        list: [
          ["Adresse e-mail", "Créer votre compte, vous connecter, vérifier l'adresse. Base légale : exécution du service que vous demandez. Conservée jusqu'à la suppression du compte, puis dans nos sauvegardes jusqu'à leur remplacement. Un compte dont l'adresse n'est jamais confirmée est effacé après 24 heures environ."],
          ["Mot de passe", "Vous connecter. Nous n'en gardons qu'une empreinte, jamais le mot de passe lui-même. Même base légale et même durée que l'adresse."],
          ["Lettres (titre, texte, signature, couverture, mise en page, photos, date)", "Les montrer aux personnes qui ont le lien. Les photos sont réduites sur votre appareil avant l'envoi, sans les informations cachées du fichier (lieu, date, appareil). Base légale : exécution du service. Conservées jusqu'à ce que vous supprimiez la lettre ou le compte, puis dans nos sauvegardes jusqu'à leur remplacement."],
          ["Adresse IP", "Limiter les tentatives et protéger le site. Base légale : intérêt légitime. Gardée en mémoire environ une heure, jamais enregistrée dans notre base."],
          ["Acceptation de cette page", "La version acceptée et la date, pour pouvoir le prouver. Base légale : intérêt légitime. Conservées jusqu'à la suppression du compte."],
        ],
      },
      {
        title: "Qui les reçoit",
        list: [
          ["Personnes qui ont le lien", "Toute personne qui possède le lien d'une lettre peut la lire et voir ses photos. Évitez d'y mettre des informations sensibles, sur vous ou sur d'autres, et demandez leur accord aux personnes photographiées."],
          ["Brevo (France)", "Envoie l'e-mail qui contient le code : reçoit votre adresse."],
          ["Cloudflare (États-Unis)", "Protège le site et vérifie, à l'inscription, que vous n'êtes pas un robot : reçoit votre adresse IP et des informations techniques sur votre navigateur. Tout le trafic du site passe par ses serveurs, y compris ce que vous saisissez et vos lettres. Des données peuvent être transférées hors de l'Union européenne, avec les garanties prévues par le contrat de Cloudflare."],
          ["Hébergeur", l.host],
        ],
      },
      {
        title: "Cookies",
        text: [
          "Un seul cookie, qui vous garde connecté pendant 30 jours au plus. Votre choix de langue est gardé dans votre navigateur. Cloudflare peut ajouter un cookie de sécurité. Aucun traceur publicitaire ni mesure d'audience : c'est pourquoi aucun bandeau ne s'affiche.",
        ],
      },
      {
        title: "Vos droits",
        text: [
          `Vous pouvez demander l'accès à vos données, leur rectification, leur effacement, leur portabilité, la limitation de leur usage, ou vous y opposer, en écrivant à ${l.contact}. Vous pouvez aussi supprimer vous-même vos lettres et votre compte dans « Mes lettres ».`,
          "Si la réponse ne vous convient pas, vous pouvez adresser une réclamation à la CNIL (www.cnil.fr).",
        ],
      },
      {
        title: "Signaler une lettre",
        text: [`Pour signaler un contenu illicite, envoyez le lien de la lettre et vos raisons à ${l.contact}.`],
      },
      {
        title: "Mentions légales",
        list: [
          ["Éditeur", l.publisher],
          ["Contact", l.contact],
          ["Hébergeur", l.host],
        ],
      },
    ],
  },
  en: {
    title: "Privacy and legal notice",
    version: (date) => `Version of ${date}`,
    incomplete: "This page is incomplete: the publisher of the site still has to state their identity, contact and host.",
    missing: "[to be completed]",
    sections: (l) => [
      {
        title: "Who is responsible for your data",
        text: [`The data controller is ${l.publisher}. For any question or request: ${l.contact}.`],
      },
      {
        title: "What happens to your email address",
        text: [
          "It is used to log you in and to send you a verification code. Nothing else: no newsletter, no advertising, no resale, and it is never shown to the people who read your letters.",
        ],
      },
      {
        title: "The data we use",
        list: [
          ["Email address", "To create your account, log you in and verify the address. Legal basis: performance of the service you ask for. Kept until the account is deleted, then in our backups until they are replaced. An account whose address is never confirmed is erased after about 24 hours."],
          ["Password", "To log you in. We only keep a fingerprint (hash) of it, never the password itself. Same legal basis and duration as the address."],
          ["Letters (title, text, signature, cover, layout, photos, date)", "To show them to the people who have the link. Photos are made smaller on your device before being sent, without the hidden information of the file (place, date, camera). Legal basis: performance of the service. Kept until you delete the letter or the account, then in our backups until they are replaced."],
          ["IP address", "To limit attempts and protect the site. Legal basis: legitimate interest. Kept in memory for about an hour, never stored in our database."],
          ["Acceptance of this page", "The version accepted and the date, so that we can prove it. Legal basis: legitimate interest. Kept until the account is deleted."],
        ],
      },
      {
        title: "Who receives it",
        list: [
          ["People who have the link", "Anyone who has the link to a letter can read it and see its photos. Avoid putting sensitive information in it, about you or others, and ask the people photographed for their agreement."],
          ["Brevo (France)", "Sends the email that contains the code: receives your address."],
          ["Cloudflare (United States)", "Protects the site and checks, at sign-up, that you are not a bot: receives your IP address and technical information about your browser. All traffic of the site goes through its servers, including what you type and your letters. Data may be transferred outside the European Union, with the safeguards set out in Cloudflare's contract."],
          ["Host", l.host],
        ],
      },
      {
        title: "Cookies",
        text: [
          "A single cookie, which keeps you logged in for 30 days at most. Your choice of language is kept in your browser. Cloudflare may add a security cookie. There is no advertising tracker or audience measurement, which is why no banner is shown.",
        ],
      },
      {
        title: "Your rights",
        text: [
          `You can ask for access to your data, its correction, erasure or portability, the restriction of its use, or object to it, by writing to ${l.contact}. You can also delete your letters and your account yourself in “My letters”.`,
          "If the answer does not satisfy you, you can lodge a complaint with the French authority, the CNIL (www.cnil.fr).",
        ],
      },
      {
        title: "Report a letter",
        text: [`To report illegal content, send the link to the letter and your reasons to ${l.contact}.`],
      },
      {
        title: "Legal notice",
        list: [
          ["Publisher", l.publisher],
          ["Contact", l.contact],
          ["Host", l.host],
        ],
      },
    ],
  },
  zh: {
    title: "隐私政策与法律声明",
    version: (date) => `版本日期：${date}`,
    incomplete: "本页尚未完成：网站发布者仍需填写其身份、联系方式和托管服务商。",
    missing: "[待填写]",
    sections: (l) => [
      {
        title: "谁对您的数据负责",
        text: [`数据控制者为 ${l.publisher}。如有任何问题或请求，请联系：${l.contact}。`],
      },
      {
        title: "您的邮箱地址会被怎样使用",
        text: ["仅用于登录和向您发送验证码。没有其他用途：不发送营销邮件，不投放广告，不转售，也绝不会向阅读您信件的人显示。"],
      },
      {
        title: "我们使用的数据",
        list: [
          ["邮箱地址", "用于创建账户、登录和验证邮箱。法律依据：履行您所请求的服务。保存至账户删除为止，此后在备份中保留至备份被替换。从未验证邮箱的账户将在约 24 小时后删除。"],
          ["密码", "用于登录。我们只保存其哈希值，绝不保存密码本身。法律依据和保存期限与邮箱地址相同。"],
          ["信件（标题、正文、署名、封面、版式、照片、日期）", "用于向持有链接的人展示。照片在发送前会在您的设备上缩小，并去除文件中的隐藏信息（地点、日期、相机）。法律依据：履行服务。保存至您删除该信件或账户为止，此后在备份中保留至备份被替换。"],
          ["IP 地址", "用于限制尝试次数和保护网站。法律依据：合法利益。仅在内存中保留约一小时，从不写入我们的数据库。"],
          ["对本页的接受记录", "所接受的版本和日期，用于留存证明。法律依据：合法利益。保存至账户删除为止。"],
        ],
      },
      {
        title: "谁会接收这些数据",
        list: [
          ["持有链接的人", "任何持有信件链接的人都能阅读该信件并查看其中的照片。请勿在信中放入您或他人的敏感信息，使用他人照片前请征得其同意。"],
          ["Brevo（法国）", "发送含验证码的邮件：会收到您的邮箱地址。"],
          ["Cloudflare（美国）", "保护网站，并在注册时确认您不是机器人：会收到您的 IP 地址和浏览器技术信息。本站所有流量都经过其服务器，包括您输入的内容和信件。数据可能被传输至欧盟以外，并受 Cloudflare 合同所规定的保障措施约束。"],
          ["托管服务商", l.host],
        ],
      },
      {
        title: "Cookie",
        text: ["仅使用一个 Cookie，让您最多保持登录 30 天。您选择的语言保存在您的浏览器中。Cloudflare 可能会添加一个安全 Cookie。本站没有广告跟踪或访问统计，因此不显示 Cookie 横幅。"],
      },
      {
        title: "您的权利",
        text: [
          `您可以写信至 ${l.contact}，要求访问、更正、删除或转移您的数据，限制其使用，或提出反对。您也可以在“我的信件”中自行删除信件和账户。`,
          "如果对答复不满意，您可以向法国数据保护机构 CNIL（www.cnil.fr）投诉。",
        ],
      },
      {
        title: "举报信件",
        text: [`如需举报违法内容，请将信件链接和理由发送至 ${l.contact}。`],
      },
      {
        title: "法律声明",
        list: [
          ["发布者", l.publisher],
          ["联系方式", l.contact],
          ["托管服务商", l.host],
        ],
      },
    ],
  },
};

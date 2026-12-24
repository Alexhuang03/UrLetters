import { LIMITS } from "../shared/api.ts";
import type { Credentials, ErrorCode, Letter, LetterDraft, OwnLetter, PasswordChange, User } from "../shared/api.ts";

type Failure = ErrorCode | "network";

const MESSAGES: Record<Failure, string> = {
  invalid_input: "Certaines informations ne sont pas valides. Vérifiez-les puis réessayez.",
  unauthorized: "Votre session a expiré. Reconnectez-vous.",
  invalid_credentials: "Adresse e-mail ou mot de passe incorrect.",
  forbidden: "Cette demande a été refusée. Rechargez la page puis réessayez.",
  not_found: "Cette lettre n'existe pas ou a été supprimée.",
  email_taken: "Un compte existe déjà avec cette adresse e-mail. Connectez-vous.",
  quota: `Vous avez atteint la limite de ${LIMITS.lettersPerUser} lettres. Supprimez-en une pour continuer.`,
  too_large: "Votre lettre est trop volumineuse. Raccourcissez-la puis réessayez.",
  rate_limited: "Trop de tentatives. Patientez un instant avant de réessayer.",
  server_error: "Le serveur a rencontré un problème. Réessayez dans un instant.",
  network: "Connexion impossible. Vérifiez votre réseau puis réessayez.",
};

export class ApiError extends Error {
  code: Failure;
  constructor(code: Failure) {
    super(MESSAGES[code]);
    this.code = code;
  }
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : MESSAGES.server_error);

// No `mode: "same-origin"`: with the no-referrer policy it would send `Origin: null`.
async function call<T>(method: "GET" | "POST" | "DELETE", path: string, body?: object): Promise<T> {
  let res: Response;
  let data: any;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body && { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError("network");
  }
  if (res.status === 204) return undefined as T;
  try {
    data = await res.json();
  } catch {
    throw new ApiError("server_error");
  }
  if (!res.ok) throw new ApiError(Object.hasOwn(MESSAGES, data?.error) ? data.error : "server_error");
  return data as T;
}

export const signup = (c: Credentials) => call<User>("POST", "/signup", c);
export const login = (c: Credentials) => call<User>("POST", "/login", c);
export const logout = () => call<void>("POST", "/logout", {});
export const changePassword = (c: PasswordChange) => call<void>("POST", "/account/password", c);
export const deleteAccount = (password: string) => call<void>("POST", "/account/delete", { password });
export const createLetter = (d: LetterDraft) => call<{ token: string }>("POST", "/letters", d);
export const listLetters = () => call<OwnLetter[]>("GET", "/letters");
export const getLetter = (token: string) => call<Letter>("GET", `/letters/${token}`);
export const deleteLetter = (token: string) => call<void>("DELETE", `/letters/${token}`);

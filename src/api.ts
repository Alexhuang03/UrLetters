import type { Config, Credentials, ErrorCode, Letter, Lang, LetterDraft, OwnLetter, PasswordChange, SignupRequest, User } from "../shared/api.ts";
import { strings } from "./i18n/index.ts";

type Failure = ErrorCode | "network";

export class ApiError extends Error {
  code: Failure;
  constructor(code: Failure) {
    super(code);
    this.code = code;
  }
}

export const errorMessage = (e: unknown) => strings().errors[e instanceof ApiError ? e.code : "server_error"];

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
  if (!res.ok) throw new ApiError(Object.hasOwn(strings().errors, data?.error) ? data.error : "server_error");
  return data as T;
}

export const getConfig = () => call<Config>("GET", "/config");
export const signup = (s: SignupRequest) => call<User>("POST", "/signup", s);
export const login = (c: Credentials) => call<User>("POST", "/login", c);
export const logout = () => call<void>("POST", "/logout", {});
export const verify = (code: string) => call<void>("POST", "/verify", { code });
export const resendCode = (lang: Lang) => call<void>("POST", "/verify/resend", { lang });
export const changePassword = (c: PasswordChange) => call<void>("POST", "/account/password", c);
export const deleteAccount = (password: string) => call<void>("POST", "/account/delete", { password });
export const createLetter = (d: LetterDraft) => call<{ token: string }>("POST", "/letters", d);
export const listLetters = () => call<OwnLetter[]>("GET", "/letters");
export const getLetter = (token: string) => call<Letter>("GET", `/letters/${token}`);
export const deleteLetter = (token: string) => call<void>("DELETE", `/letters/${token}`);

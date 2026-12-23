/**
 * Auth token storage.
 *
 * - "Remember me" ON  -> localStorage   (survives browser restarts)
 * - "Remember me" OFF -> sessionStorage (cleared when the tab closes)
 *
 * The token is only ever sent in an `Authorization: Bearer` header. If your backend can issue
 * httpOnly + SameSite cookies, prefer that and make `credentials: 'include'` the transport instead.
 */
const TOKEN_KEY = 'flowdesk.token';

export function getToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string, remember: boolean): void {
  clearToken();
  try {
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable (private mode) – session will simply not persist */
  }
}

export function clearToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* noop */
  }
}

export function isTokenPersistent(): boolean {
  try {
    return localStorage.getItem(TOKEN_KEY) !== null;
  } catch {
    return false;
  }
}

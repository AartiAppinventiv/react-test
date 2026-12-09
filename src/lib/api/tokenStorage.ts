const STORAGE_KEY = 'auth_token'

/**
 * Keeps the access token in memory and mirrors it to sessionStorage so a page
 * refresh keeps the user signed in. Closing the tab signs them out.
 * Assumption: with a real backend, prefer an httpOnly refresh cookie and keep
 * only a short-lived access token here.
 */
let token: string | null = sessionStorage.getItem(STORAGE_KEY)

export const tokenStorage = {
  get: () => token,
  set(next: string) {
    token = next
    sessionStorage.setItem(STORAGE_KEY, next)
  },
  clear() {
    token = null
    sessionStorage.removeItem(STORAGE_KEY)
  },
}

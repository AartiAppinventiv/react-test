import { http } from '../../../lib/api/httpClient'
import type { LoginRequest, LoginResponse, User } from '../types'

export const authApi = {
  login: (body: LoginRequest) => http.post<LoginResponse>('/auth/login', body),
  me: (signal?: AbortSignal) => http.get<User>('/auth/me', { signal }),
}

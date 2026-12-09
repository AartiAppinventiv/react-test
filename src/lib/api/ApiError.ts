import type { ErrorResponseBody } from './types'

/**
 * The single error type the UI ever sees. Network failures, HTTP errors and
 * unexpected throws are all normalised into this shape.
 */
export class ApiError extends Error {
  readonly status: number
  readonly fieldErrors?: Record<string, string>

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'The request was not valid.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to do that.',
  404: 'We could not find what you were looking for.',
  422: 'Please fix the highlighted fields.',
  500: 'Something went wrong on our side. Please try again.',
}

export async function apiErrorFromResponse(response: Response): Promise<ApiError> {
  let body: ErrorResponseBody = {}
  try {
    body = (await response.json()) as ErrorResponseBody
  } catch {
    // Body was empty or not JSON: fall back to the default message.
  }
  const message =
    body.message ?? DEFAULT_MESSAGES[response.status] ?? `Request failed (${response.status}).`
  return new ApiError(response.status, message, body.fieldErrors)
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof DOMException && error.name === 'AbortError') {
    return new ApiError(0, 'The request was cancelled.')
  }
  return new ApiError(0, 'Network error. Check your connection and try again.')
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError'
}

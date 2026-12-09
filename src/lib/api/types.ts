/** Shape every list endpoint returns. */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

/** Shape every error response body is expected to have. */
export interface ErrorResponseBody {
  message?: string
  fieldErrors?: Record<string, string>
}

import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button, TextField } from '../../../components/ui'
import { useForm, type FieldErrors } from '../../../hooks/useForm'
import { toApiError } from '../../../lib/api/ApiError'
import type { LoginRequest } from '../types'
import { useAuth } from '../useAuth'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values: LoginRequest): FieldErrors<LoginRequest> {
  const errors: FieldErrors<LoginRequest> = {}
  if (!values.email.trim()) errors.email = 'Email is required.'
  else if (!EMAIL_PATTERN.test(values.email)) errors.email = 'Enter a valid email address.'
  if (!values.password) errors.password = 'Password is required.'
  return errors
}

export function LoginPage() {
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)
  const form = useForm<LoginRequest>({ email: '', password: '' }, validate)

  const from = (location.state as { from?: string } | null)?.from ?? '/tasks'
  if (status === 'authenticated') return <Navigate to={from} replace />

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null)
    try {
      await login(values)
      navigate(from, { replace: true })
    } catch (error) {
      setFormError(toApiError(error).message)
    }
  })

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">
          Demo account: <code>demo@example.com</code> / <code>password123</code>
        </p>

        <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}
          <TextField label="Email" type="email" autoComplete="email" {...form.field('email')} />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            {...form.field('password')}
          />
          <Button type="submit" isLoading={form.isSubmitting}>
            Sign in
          </Button>
        </form>
      </div>
    </main>
  )
}

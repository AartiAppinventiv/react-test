import { useState, type ChangeEvent, type FormEvent } from 'react'

export type FieldErrors<T> = Partial<Record<keyof T, string>>

/**
 * Small form helper shared by the login and task forms: holds values,
 * validates on submit, then re-validates on every change after the first
 * submit so messages clear as the user fixes them.
 */
export function useForm<T extends Record<keyof T, string>>(
  initialValues: T,
  validate: (values: T) => FieldErrors<T>,
) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<FieldErrors<T>>({})
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function setValue<K extends keyof T>(name: K, value: T[K]) {
    const next = { ...values, [name]: value }
    setValues(next)
    if (hasSubmitted) setErrors(validate(next))
  }

  /** Props for a TextField / SelectField bound to `name`. */
  function field<K extends keyof T & string>(name: K) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
        setValue(name, event.target.value as T[K]),
    }
  }

  function handleSubmit(onValid: (values: T) => Promise<void> | void) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      setHasSubmitted(true)
      const nextErrors = validate(values)
      setErrors(nextErrors)

      const firstInvalid = Object.keys(nextErrors)[0]
      if (firstInvalid) {
        const element = event.currentTarget.elements.namedItem(firstInvalid)
        if (element instanceof HTMLElement) element.focus()
        return
      }

      setIsSubmitting(true)
      try {
        await onValid(values)
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  return { values, errors, setErrors, field, handleSubmit, isSubmitting }
}

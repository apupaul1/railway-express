export type AuthField = "name" | "email" | "password" | "confirmPassword"

export type AuthFieldErrors = Partial<Record<AuthField, string>>

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function addError(
  errors: AuthFieldErrors,
  field: AuthField,
  message: string | undefined
) {
  if (message) {
    errors[field] = message
  }
}

export function validateName(value: string): string | undefined {
  if (value.trim().length > 100) {
    return "Name must be 100 characters or fewer."
  }
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim()

  if (!email) {
    return "Enter your email address."
  }

  if (email.length > 254) {
    return "Email must be 254 characters or fewer."
  }

  if (!emailPattern.test(email)) {
    return "Enter a valid email address."
  }
}

export function validateSignInPassword(value: string): string | undefined {
  if (!value) {
    return "Enter your password."
  }

  if (value.length > 128) {
    return "Password must be 128 characters or fewer."
  }
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) {
    return "Create a password."
  }

  if (value.length < 8) {
    return "Use at least 8 characters."
  }

  if (value.length > 128) {
    return "Password must be 128 characters or fewer."
  }
}

export function validateConfirmPassword(
  password: string,
  confirmation: string
): string | undefined {
  if (!confirmation) {
    return "Re-enter your password."
  }

  if (confirmation !== password) {
    return "Passwords do not match."
  }
}

export function validateSignIn(values: {
  email: string
  password: string
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {}

  addError(errors, "email", validateEmail(values.email))
  addError(errors, "password", validateSignInPassword(values.password))

  return errors
}

export function validateSignUp(values: {
  name: string
  email: string
  password: string
  confirmPassword: string
}): AuthFieldErrors {
  const errors: AuthFieldErrors = {}

  addError(errors, "name", validateName(values.name))
  addError(errors, "email", validateEmail(values.email))
  addError(errors, "password", validateNewPassword(values.password))
  addError(
    errors,
    "confirmPassword",
    validateConfirmPassword(values.password, values.confirmPassword)
  )

  return errors
}

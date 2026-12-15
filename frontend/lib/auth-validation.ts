import type {
  AuthField,
  AuthFieldErrors,
  SignInValues,
  SignUpValues,
} from "@/types/auth"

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

export function validateImageUrl(value: string): string | undefined {
  const url = value.trim()

  if (!url) {
    return undefined
  }

  if (url.length > 2048) {
    return "Image URL must be 2048 characters or fewer."
  }

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return "Enter a valid image URL."
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "Image URL must start with http:// or https://."
  }
}

export function validateSignIn(values: SignInValues): AuthFieldErrors {
  const errors: AuthFieldErrors = {}

  addError(errors, "email", validateEmail(values.email))
  addError(errors, "password", validateSignInPassword(values.password))

  return errors
}

export function validateSignUp(values: SignUpValues): AuthFieldErrors {
  const errors: AuthFieldErrors = {}

  addError(errors, "name", validateName(values.name))
  addError(errors, "email", validateEmail(values.email))
  addError(errors, "password", validateNewPassword(values.password))
  addError(
    errors,
    "confirmPassword",
    validateConfirmPassword(values.password, values.confirmPassword)
  )
  addError(errors, "image", validateImageUrl(values.image))

  return errors
}

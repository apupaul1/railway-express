export type AuthField =
  | "name"
  | "email"
  | "password"
  | "confirmPassword"
  | "image"

export type SignInField = Extract<AuthField, "email" | "password">

export type AuthFieldErrors = Partial<Record<AuthField, string>>

export type SignInValues = {
  email: string
  password: string
}

export type SignUpValues = {
  name: string
  email: string
  password: string
  confirmPassword: string
  image: string
}

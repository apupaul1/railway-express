"use client"

import { useState, type FormEvent } from "react"
import { User } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { GoogleButton } from "@/components/auth/google-button"
import { PasswordInput } from "@/components/auth/password-input"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"
import { validateSignUp } from "@/lib/auth-validation"
import type { AuthField } from "@/types/auth"

const initialValues = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  image: "",
}

export function SignUpForm() {
  const router = useRouter()
  const [values, setValues] = useState(initialValues)
  const [touched, setTouched] = useState<Partial<Record<AuthField, boolean>>>(
    {}
  )
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState(false)

  const errors = validateSignUp(values)
  const errorCount = Object.keys(errors).length
  const visibleError = (field: AuthField) =>
    submitted || touched[field] ? errors[field] : undefined
  const nameError = visibleError("name")
  const emailError = visibleError("email")
  const passwordError = visibleError("password")
  const confirmPasswordError = visibleError("confirmPassword")
  const imageError = visibleError("image")
  const initials = values.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")

  function updateValue(field: AuthField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function markTouched(field: AuthField) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    if (errorCount > 0) {
      const form = event.currentTarget
      requestAnimationFrame(() => {
        form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
      })
      return
    }

    if (pending) {
      return
    }

    setPending(true)
    const { error } = await authClient.signUp.email({
      name: values.name.trim(),
      email: values.email.trim(),
      password: values.password,
      image: values.image.trim() || undefined,
    })
    setPending(false)

    if (error) {
      // Generic on purpose: never reveal whether the account already exists.
      toast.error(
        error.status === 429
          ? "Too many attempts. Please wait a moment and try again."
          : "We couldn't create your account. Check your details and try again."
      )
      return
    }

    toast.success("Account created. Welcome aboard!")
    router.refresh()
    router.push("/")
  }

  return (
    <div>
      <h1 className="text-2xl leading-none font-medium tracking-tight text-ink-900">
        Create your account
      </h1>
      <p className="mt-3 text-sm leading-7 text-ink-600">
        One account keeps every booking, PNR and seat detail in one place.
      </p>

      {submitted && errorCount >= 3 ? (
        <p
          className="mt-6 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm leading-5 text-destructive"
          role="alert"
        >
          Check the highlighted fields and try again.
        </p>
      ) : null}

      <div className="mt-4">
        <GoogleButton />
      </div>

      <FieldSeparator className="my-4">or</FieldSeparator>

      <form noValidate onSubmit={handleSubmit}>
        <FieldGroup className="grid grid-cols-1 md:grid-cols-2">
          <Field
            data-invalid={imageError ? "true" : undefined}
            className="md:col-span-2"
          >
            <FieldLabel htmlFor="sign-up-image">
              Profile image URL
              <span className="font-normal text-ink-500">(optional)</span>
            </FieldLabel>
            <div className="flex items-center gap-3">
              <Avatar aria-hidden="true" className="size-12 shrink-0">
                <AvatarFallback>
                  {initials ? (
                    initials
                  ) : (
                    <User aria-hidden="true" className="size-5" />
                  )}
                </AvatarFallback>
                <AvatarImage alt="" src={values.image.trim() || undefined} />
              </Avatar>
              <Input
                aria-describedby={
                  imageError ? "sign-up-image-error" : "sign-up-image-hint"
                }
                aria-invalid={imageError ? true : undefined}
                id="sign-up-image"
                inputMode="url"
                name="image"
                onBlur={() => markTouched("image")}
                onChange={(event) => updateValue("image", event.target.value)}
                placeholder="https://example.com/photo.jpg"
                spellCheck={false}
                type="url"
                value={values.image}
              />
            </div>
            {imageError ? null : (
              <FieldDescription
                className="text-ink-600"
                id="sign-up-image-hint"
              >
              </FieldDescription>
            )}
            <FieldError id="sign-up-image-error">{imageError}</FieldError>
          </Field>
          <Field data-invalid={nameError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-up-name">
              Name
              <span className="font-normal text-ink-500">(optional)</span>
            </FieldLabel>
            <Input
              aria-describedby={nameError ? "sign-up-name-error" : undefined}
              aria-invalid={nameError ? true : undefined}
              autoComplete="name"
              id="sign-up-name"
              name="name"
              onBlur={() => markTouched("name")}
              onChange={(event) => updateValue("name", event.target.value)}
              placeholder="Your name"
              value={values.name}
            />
            <FieldError id="sign-up-name-error">{nameError}</FieldError>
          </Field>

          <Field data-invalid={emailError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-up-email">Email</FieldLabel>
            <Input
              aria-describedby={emailError ? "sign-up-email-error" : undefined}
              aria-invalid={emailError ? true : undefined}
              autoCapitalize="none"
              autoComplete="email"
              id="sign-up-email"
              inputMode="email"
              name="email"
              onBlur={() => markTouched("email")}
              onChange={(event) => updateValue("email", event.target.value)}
              placeholder="you@example.com"
              spellCheck={false}
              type="email"
              value={values.email}
            />
            <FieldError id="sign-up-email-error">{emailError}</FieldError>
          </Field>

          <Field
            data-invalid={passwordError ? "true" : undefined}
            className="md:col-span-2"
          >
            <FieldLabel htmlFor="sign-up-password">Password</FieldLabel>
            <PasswordInput
              aria-describedby={
                passwordError
                  ? "sign-up-password-error"
                  : "sign-up-password-hint"
              }
              aria-invalid={passwordError ? true : undefined}
              autoComplete="new-password"
              id="sign-up-password"
              name="password"
              onBlur={() => markTouched("password")}
              onChange={(event) => updateValue("password", event.target.value)}
              placeholder="Create a password"
              value={values.password}
            />
            {passwordError ? null : (
              <FieldDescription
                className="text-ink-600"
                id="sign-up-password-hint"
              >
                Use 8 or more characters. A mix of letters and numbers is
                stronger.
              </FieldDescription>
            )}
            <FieldError id="sign-up-password-error">{passwordError}</FieldError>
          </Field>

          <Field
            data-invalid={confirmPasswordError ? "true" : undefined}
            className="md:col-span-2"
          >
            <FieldLabel htmlFor="sign-up-confirm-password">
              Confirm password
            </FieldLabel>
            <PasswordInput
              aria-describedby={
                confirmPasswordError
                  ? "sign-up-confirm-password-error"
                  : undefined
              }
              aria-invalid={confirmPasswordError ? true : undefined}
              autoComplete="new-password"
              id="sign-up-confirm-password"
              name="confirmPassword"
              onBlur={() => markTouched("confirmPassword")}
              onChange={(event) =>
                updateValue("confirmPassword", event.target.value)
              }
              placeholder="Re-enter your password"
              value={values.confirmPassword}
            />
            <FieldError id="sign-up-confirm-password-error">
              {confirmPasswordError}
            </FieldError>
          </Field>
        </FieldGroup>

        <Button
          className="mt-6 w-full py-5"
          disabled={pending}
          type="submit"
        >
          {pending ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-7 text-sm leading-6 text-ink-600">
        Already have an account?{" "}
        <Link
          className="font-medium text-brand-700 underline-offset-4 hover:text-brand-800 hover:underline"
          href="/sign-in"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}

"use client"

import * as React from "react"
import Link from "next/link"

import {
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/form-styles"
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
import { Input } from "@/components/ui/input"
import { validateSignUp } from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type FieldName = "name" | "email" | "password" | "confirmPassword"

const initialValues = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
}

export function SignUpForm() {
  const [values, setValues] = React.useState(initialValues)
  const [touched, setTouched] = React.useState<
    Partial<Record<FieldName, boolean>>
  >({})
  const [submitted, setSubmitted] = React.useState(false)
  const [validated, setValidated] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)

  const errors = validateSignUp(values)
  const nameError = submitted || touched.name ? errors.name : undefined
  const emailError = submitted || touched.email ? errors.email : undefined
  const passwordError =
    submitted || touched.password ? errors.password : undefined
  const confirmPasswordError =
    submitted || touched.confirmPassword ? errors.confirmPassword : undefined
  const errorCount = Object.keys(errors).length

  function updateValue(field: FieldName, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setValidated(false)
  }

  function markTouched(field: FieldName) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    if (errorCount > 0) {
      setValidated(false)
      requestAnimationFrame(() => {
        formRef.current
          ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
          ?.focus()
      })
      return
    }

    setValidated(true)
  }

  return (
    <div>
      <h1 className="text-[34px] leading-[1.08] font-medium tracking-[-0.03em] text-ink-900 sm:text-[38px]">
        Create your account
      </h1>
      <p className="mt-3 text-base leading-7 tracking-[-0.01em] text-ink-600">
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

      {validated ? (
        <p
          className="mt-6 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-5 text-brand-900"
          role="status"
        >
          Validated. Account creation isn&apos;t wired up yet — this is a UI
          preview.
        </p>
      ) : null}

      <div className="mt-8">
        <GoogleButton />
      </div>

      <FieldSeparator className="my-6">or</FieldSeparator>

      <form noValidate onSubmit={handleSubmit} ref={formRef}>
        <FieldGroup>
          <Field data-invalid={nameError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-up-name">
              Name
              <span className="font-normal text-ink-500">(optional)</span>
            </FieldLabel>
            <Input
              aria-describedby={nameError ? "sign-up-name-error" : undefined}
              aria-invalid={nameError ? true : undefined}
              autoComplete="name"
              className={authInputClassName}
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
              className={authInputClassName}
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

          <Field data-invalid={passwordError ? "true" : undefined}>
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

          <Field data-invalid={confirmPasswordError ? "true" : undefined}>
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

        <Button className={cn(authSubmitClassName, "mt-6")} type="submit">
          Create account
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

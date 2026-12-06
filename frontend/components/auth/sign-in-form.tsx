"use client"

import * as React from "react"
import Link from "next/link"

import { GoogleButton } from "@/components/auth/google-button"
import {
  authInputClassName,
  authSubmitClassName,
} from "@/components/auth/form-styles"
import { PasswordInput } from "@/components/auth/password-input"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { validateSignIn } from "@/lib/auth-validation"
import { cn } from "@/lib/utils"

type FieldName = "email" | "password"

export function SignInForm() {
  const [values, setValues] = React.useState({ email: "", password: "" })
  const [touched, setTouched] = React.useState<
    Partial<Record<FieldName, boolean>>
  >({})
  const [submitted, setSubmitted] = React.useState(false)
  const [validated, setValidated] = React.useState(false)
  const formRef = React.useRef<HTMLFormElement>(null)

  const errors = validateSignIn(values)
  const emailError = submitted || touched.email ? errors.email : undefined
  const passwordError =
    submitted || touched.password ? errors.password : undefined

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

    if (Object.keys(errors).length > 0) {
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
        Sign in
      </h1>
      <p className="mt-3 text-base leading-7 tracking-[-0.01em] text-ink-600">
        Welcome back. Your bookings, PNRs and seat details are right where you
        left them.
      </p>

      {validated ? (
        <p
          className="mt-6 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm leading-5 text-brand-900"
          role="status"
        >
          Validated. Sign-in isn&apos;t wired up yet — this is a UI preview.
        </p>
      ) : null}

      <div className="mt-8">
        <GoogleButton />
      </div>

      <FieldSeparator className="my-6">or</FieldSeparator>

      <form noValidate onSubmit={handleSubmit} ref={formRef}>
        <FieldGroup>
          <Field data-invalid={emailError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
            <Input
              aria-describedby={emailError ? "sign-in-email-error" : undefined}
              aria-invalid={emailError ? true : undefined}
              autoCapitalize="none"
              autoComplete="email"
              className={authInputClassName}
              id="sign-in-email"
              inputMode="email"
              name="email"
              onBlur={() => markTouched("email")}
              onChange={(event) => updateValue("email", event.target.value)}
              placeholder="you@example.com"
              spellCheck={false}
              type="email"
              value={values.email}
            />
            <FieldError id="sign-in-email-error">{emailError}</FieldError>
          </Field>

          <Field data-invalid={passwordError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
            <PasswordInput
              aria-describedby={
                passwordError ? "sign-in-password-error" : undefined
              }
              aria-invalid={passwordError ? true : undefined}
              autoComplete="current-password"
              id="sign-in-password"
              name="password"
              onBlur={() => markTouched("password")}
              onChange={(event) => updateValue("password", event.target.value)}
              placeholder="Enter your password"
              value={values.password}
            />
            <FieldError id="sign-in-password-error">{passwordError}</FieldError>
          </Field>
        </FieldGroup>

        <Button className={cn(authSubmitClassName, "mt-6")} type="submit">
          Sign in
        </Button>
      </form>

      <p className="mt-7 text-sm leading-6 text-ink-600">
        New to RailBondhu?{" "}
        <Link
          className="font-medium text-brand-700 underline-offset-4 hover:text-brand-800 hover:underline"
          href="/sign-up"
        >
          Create an account
        </Link>
      </p>
    </div>
  )
}

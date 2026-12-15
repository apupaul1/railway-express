"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"

import { GoogleButton } from "@/components/auth/google-button"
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
import type { SignInField } from "@/types/auth"
import { toast } from "sonner"
import { authClient } from "@/lib/auth-client"

export function SignInForm() {
  const router = useRouter()
  const [values, setValues] = useState({ email: "", password: "" })
  const [touched, setTouched] = useState<Partial<Record<SignInField, boolean>>>(
    {}
  )
  const [submitted, setSubmitted] = useState(false)
  const [pending, setPending] = useState(false)

  const errors = validateSignIn(values)
  const emailError = submitted || touched.email ? errors.email : undefined
  const passwordError =
    submitted || touched.password ? errors.password : undefined

  function updateValue(field: SignInField, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function markTouched(field: SignInField) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)

    if (Object.keys(errors).length > 0) {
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
    const { error } = await authClient.signIn.email({
      email: values.email.trim(),
      password: values.password,
    })
    setPending(false)

    if (error) {
      // Generic on purpose: never reveal whether the email exists.
      toast.error(
        error.status === 429
          ? "Too many attempts. Please wait a moment and try again."
          : "Email or password is incorrect."
      )
      return
    }

    toast.success("Signed in successfully. Welcome back!")
    router.refresh()
    router.push("/")
  }

  return (
    <div>
      <h1 className="text-2xl leading-none font-medium tracking-tight text-ink-900">
        Sign in
      </h1>
      <p className="mt-3 text-sm leading-7 text-ink-600">
        Welcome back. Your bookings, PNRs and seat details are right where you
        left them.
      </p>

      <div className="mt-8">
        <GoogleButton />
      </div>

      <FieldSeparator className="my-6">or</FieldSeparator>

      <form noValidate onSubmit={handleSubmit}>
        <FieldGroup>
          <Field data-invalid={emailError ? "true" : undefined}>
            <FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
            <Input
              aria-describedby={emailError ? "sign-in-email-error" : undefined}
              aria-invalid={emailError ? true : undefined}
              autoCapitalize="none"
              autoComplete="email"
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

        <Button className="mt-6 w-full py-5" disabled={pending} type="submit">
          {pending ? "Signing in…" : "Sign in"}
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

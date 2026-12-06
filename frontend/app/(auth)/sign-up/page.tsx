import type { Metadata } from "next"

import { SignUpForm } from "@/components/auth/sign-up-form"

export const metadata: Metadata = {
  title: "Create your account — RailBondhu",
  description:
    "Create a RailBondhu account to keep every booking, PNR and seat detail in one place.",
}

export default function SignUpPage() {
  return <SignUpForm />
}

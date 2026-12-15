import type { useRouter } from "next/navigation"
import { toast } from "sonner"

import { authClient } from "@/lib/auth-client"

type AppRouter = ReturnType<typeof useRouter>

export function getInitials(name: string | null | undefined, email: string) {
  const initials = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("")

  return initials || email.charAt(0).toUpperCase()
}

export async function signOut(router: AppRouter): Promise<boolean> {
  try {
    const { error } = await authClient.signOut()

    if (error) {
      toast.error("Couldn't sign out. Please try again.")
      return false
    }

    toast.success("Signed out successfully. See you soon!")
    router.refresh()
    router.push("/")
    return true
  } catch {
    toast.error("Couldn't sign out. Please try again.")
    return false
  }
}

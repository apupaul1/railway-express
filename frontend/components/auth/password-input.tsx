"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { authInputClassName } from "@/components/auth/form-styles"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function PasswordInput({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = React.useState(false)

  return (
    <div className="relative">
      <Input
        className={cn(authInputClassName, "pr-12", className)}
        type={visible ? "text" : "password"}
        {...props}
      />
      <Button
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-1.5 size-9 -translate-y-1/2 rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-900"
        onClick={() => setVisible((current) => !current)}
        size="icon"
        type="button"
        variant="ghost"
      >
        {visible ? (
          <EyeOff aria-hidden="true" className="size-[18px]" />
        ) : (
          <Eye aria-hidden="true" className="size-[18px]" />
        )}
      </Button>
    </div>
  )
}

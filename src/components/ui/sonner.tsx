"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

// sonner's CSS is unlayered, so its fixed radius, 13px text and black shadow only yield to !important.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // The app has no theme provider; "system" would turn toasts dark on dark-mode phones while the page stays light.
      theme="light"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--card-foreground)",
          "--normal-border": "var(--border)",
          fontFamily: "inherit",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          // Keep sonner's own shadow on keyboard focus: it is the toast's focus ring.
          toast: "cn-toast rounded-card! text-sm! not-focus-visible:shadow-popover!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

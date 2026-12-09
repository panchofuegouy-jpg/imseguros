"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, ToasterProps } from "sonner"
import { AlertTriangle, Check, Info, Loader2, X } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "light" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      // Arriba y al centro: es donde la vista ya está mirando.
      position="top-center"
      closeButton
      gap={10}
      offset={20}
      // Píldora de vidrio con la identidad IM: base teal profunda, línea de luz y el
      // tono del aviso solo en el ícono y el haz (estilos .isg-toast en globals.css).
      icons={{
        success: <Check strokeWidth={2.75} />,
        error: <X strokeWidth={2.75} />,
        warning: <AlertTriangle strokeWidth={2.5} />,
        info: <Info strokeWidth={2.5} />,
        loading: <Loader2 className="animate-spin" strokeWidth={2.5} />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "isg-toast",
          title: "isg-toast__title",
          description: "isg-toast__desc",
          icon: "isg-toast__icon",
          closeButton: "isg-toast__close",
          actionButton: "isg-toast__action",
          cancelButton: "isg-toast__cancel",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }

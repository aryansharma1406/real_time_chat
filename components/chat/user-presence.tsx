"use client"

import { useEffect } from "react"
import { createClient } from "@/lib/supabase/client"

type UserPresenceProps = {
  userId: string
}

export function UserPresence({ userId }: UserPresenceProps) {
  useEffect(() => {
    const supabase = createClient()

    const updateStatus = async (status: "online" | "offline") => {
      await supabase.from("profiles").update({ status }).eq("id", userId)
    }

    updateStatus("online")

    const handleVisibilityChange = () => {
      if (document.hidden) {
        updateStatus("away")
      } else {
        updateStatus("online")
      }
    }

    const handleBeforeUnload = () => {
      updateStatus("offline")
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("beforeunload", handleBeforeUnload)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("beforeunload", handleBeforeUnload)
      updateStatus("offline")
    }
  }, [userId])

  return null
}

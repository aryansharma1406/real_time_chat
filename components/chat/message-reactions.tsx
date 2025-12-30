"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Smile } from "lucide-react"

type Reaction = {
  emoji: string
  count: number
  userReacted: boolean
}

type MessageReactionsProps = {
  messageId: string
  roomId: string
  userId: string
  emojis: string[]
}

export function MessageReactions({ messageId, roomId, userId, emojis }: MessageReactionsProps) {
  const [reactions, setReactions] = useState<Reaction[]>([])
  const [showPicker, setShowPicker] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    loadReactions()

    const channel = supabase
      .channel(`reactions:${messageId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "message_reactions",
          filter: `message_id=eq.${messageId}`,
        },
        () => {
          loadReactions()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [messageId])

  const loadReactions = async () => {
    const { data, error } = await supabase
      .from("message_reactions")
      .select("emoji, user_id")
      .eq("message_id", messageId)

    if (error) {
      console.error("Error loading reactions:", error)
      return
    }

    const reactionMap: Record<string, Reaction> = {}

    data?.forEach((r) => {
      if (!reactionMap[r.emoji]) {
        reactionMap[r.emoji] = { emoji: r.emoji, count: 0, userReacted: false }
      }
      reactionMap[r.emoji].count++
      if (r.user_id === userId) {
        reactionMap[r.emoji].userReacted = true
      }
    })

    setReactions(Object.values(reactionMap))
  }

  const handleReaction = async (emoji: string) => {
    const existingReaction = reactions.find((r) => r.emoji === emoji)

    if (existingReaction?.userReacted) {
      await supabase
        .from("message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("user_id", userId)
        .eq("emoji", emoji)
    } else {
      await supabase.from("message_reactions").insert({
        message_id: messageId,
        user_id: userId,
        emoji,
      })
    }

    setShowPicker(false)
  }

  return (
    <div className="relative mt-1 flex items-center gap-1">
      {reactions.map((reaction) => (
        <button
          key={reaction.emoji}
          onClick={() => handleReaction(reaction.emoji)}
          className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs transition-colors ${
            reaction.userReacted
              ? "bg-blue-600/20 text-blue-400 ring-1 ring-blue-600"
              : "bg-slate-800 text-slate-400 hover:bg-slate-700"
          }`}
        >
          <span>{reaction.emoji}</span>
          <span className="text-xs">{reaction.count}</span>
        </button>
      ))}

      <div className="relative opacity-0 transition-opacity group-hover:opacity-100">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowPicker(!showPicker)}
          className="h-6 px-2 text-slate-400 hover:text-white"
        >
          <Smile className="h-3 w-3" />
        </Button>

        {showPicker && (
          <div className="absolute bottom-full left-0 mb-1 flex gap-1 rounded-lg border border-slate-700 bg-slate-800 p-2 shadow-lg">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleReaction(emoji)}
                className="rounded p-1 text-lg transition-colors hover:bg-slate-700"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

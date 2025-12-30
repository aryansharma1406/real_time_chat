"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Hash } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

type Room = {
  id: string
  name: string
  description: string | null
  is_private: boolean
  created_at: string
}

type JoinRoomDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  availableRooms: Room[]
}

export function JoinRoomDialog({ open, onOpenChange, userId, availableRooms }: JoinRoomDialogProps) {
  const [joiningRoomId, setJoiningRoomId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleJoinRoom = async (roomId: string) => {
    setJoiningRoomId(roomId)
    setError(null)

    try {
      const supabase = createClient()

      const { error: joinError } = await supabase.from("room_members").insert({
        room_id: roomId,
        user_id: userId,
        role: "member",
      })

      if (joinError) throw joinError

      onOpenChange(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room")
    } finally {
      setJoiningRoomId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-slate-700 bg-slate-800 text-white">
        <DialogHeader>
          <DialogTitle>Join a room</DialogTitle>
          <DialogDescription className="text-slate-400">Browse and join available public rooms</DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-96">
          <div className="space-y-2">
            {availableRooms.length > 0 ? (
              availableRooms.map((room) => (
                <div
                  key={room.id}
                  className="flex items-center justify-between rounded border border-slate-700 bg-slate-900 p-3"
                >
                  <div className="flex items-start gap-3">
                    <Hash className="mt-0.5 h-5 w-5 flex-shrink-0 text-slate-400" />
                    <div>
                      <p className="font-medium text-white">{room.name}</p>
                      {room.description && <p className="text-sm text-slate-400">{room.description}</p>}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleJoinRoom(room.id)}
                    disabled={joiningRoomId === room.id}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {joiningRoomId === room.id ? "Joining..." : "Join"}
                  </Button>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-sm text-slate-400">No available rooms to join</p>
            )}
          </div>
        </ScrollArea>
        {error && <p className="text-sm text-red-400">{error}</p>}
      </DialogContent>
    </Dialog>
  )
}

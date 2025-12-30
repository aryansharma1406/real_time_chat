"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

type CreateRoomDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
}

export function CreateRoomDialog({ open, onOpenChange, userId }: CreateRoomDialogProps) {
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [isPrivate, setIsPrivate] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      const supabase = createClient()

      // Create the room
      const { data: room, error: roomError } = await supabase
        .from("chat_rooms")
        .insert({
          name,
          description: description || null,
          is_private: isPrivate,
          created_by: userId,
        })
        .select()
        .single()

      if (roomError) throw roomError

      // Add the creator as a room member with admin role
      const { error: memberError } = await supabase.from("room_members").insert({
        room_id: room.id,
        user_id: userId,
        role: "admin",
      })

      if (memberError) throw memberError

      // Reset form
      setName("")
      setDescription("")
      setIsPrivate(false)
      onOpenChange(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-slate-700 bg-slate-800 text-white">
        <DialogHeader>
          <DialogTitle>Create a new room</DialogTitle>
          <DialogDescription className="text-slate-400">
            Create a space for you and others to chat together
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Room name</Label>
              <Input
                id="name"
                placeholder="general"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="border-slate-600 bg-slate-900 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                placeholder="What's this room about?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="border-slate-600 bg-slate-900 text-white"
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="private">Private room</Label>
                <p className="text-xs text-slate-400">Only invited members can join</p>
              </div>
              <Switch id="private" checked={isPrivate} onCheckedChange={setIsPrivate} />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create room"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

"use client"

import type { User } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { MessageCircle, Plus, Hash, LogOut, Users } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { CreateRoomDialog } from "./create-room-dialog"
import { useState, useEffect } from "react"
import { JoinRoomDialog } from "./join-room-dialog"
import { handleSignOut } from "@/lib/auth"

type Profile = {
  id: string
  username: string
  avatar_url: string | null
  status: string
}

type Room = {
  id: string
  name: string
  description: string | null
  is_private: boolean
  created_at: string
}

type ChatSidebarProps = {
  user: User
  profile: Profile | null
  userRooms: Room[]
  publicRooms: Room[]
  selectedRoomId: string | null
  onRoomSelect: (roomId: string) => void
}

export function ChatSidebar({ user, profile, userRooms, publicRooms, selectedRoomId, onRoomSelect }: ChatSidebarProps) {
  const router = useRouter()
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isJoinDialogOpen, setIsJoinDialogOpen] = useState(false)
  const [rooms, setRooms] = useState(userRooms)
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({})
  const supabase = createClient()

  useEffect(() => {
    setRooms(userRooms)
    loadUnreadCounts()

    const channel = supabase
      .channel("room-members")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_members",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          router.refresh()
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "unread_messages",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          loadUnreadCounts()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [userRooms, user.id])

  const loadUnreadCounts = async () => {
    const { data, error } = await supabase
      .from("unread_messages")
      .select("room_id, unread_count")
      .eq("user_id", user.id)

    if (error) {
      console.error("Error loading unread counts:", error)
      return
    }

    const counts: Record<string, number> = {}
    data?.forEach((item) => {
      counts[item.room_id] = item.unread_count
    })
    setUnreadCounts(counts)
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const availablePublicRooms = publicRooms.filter((room) => !rooms.some((ur) => ur.id === room.id))

  return (
    <aside className="flex w-64 flex-col border-r border-slate-800 bg-slate-900">
      {/* Header */}
      <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-4">
        <MessageCircle className="h-5 w-5 text-blue-400" />
        <span className="text-lg font-semibold text-white">ChatApp</span>
      </div>

      {/* User profile */}
      <div className="border-b border-slate-800 p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10 border-2 border-slate-700">
            <AvatarFallback className="bg-blue-600 text-sm font-semibold text-white">
              {getInitials(profile?.username || user.email || "U")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium text-white">{profile?.username || user.email}</p>
            <p className="text-xs text-slate-400">{profile?.status || "online"}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={handleSignOut} className="text-slate-400 hover:text-white">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Rooms list */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {/* Your Rooms */}
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between px-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Your Rooms</h3>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-slate-400 hover:text-white"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="space-y-1">
              {rooms.length > 0 ? (
                rooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => onRoomSelect(room.id)}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm transition-colors ${
                      selectedRoomId === room.id
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <Hash className="h-4 w-4 flex-shrink-0" />
                    <span className="flex-1 truncate">{room.name}</span>
                    {unreadCounts[room.id] > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white">
                        {unreadCounts[room.id] > 99 ? "99+" : unreadCounts[room.id]}
                      </span>
                    )}
                  </button>
                ))
              ) : (
                <p className="px-2 text-xs text-slate-500">No rooms yet</p>
              )}
            </div>
          </div>

          {/* Available Rooms */}
          {availablePublicRooms.length > 0 && (
            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between px-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Available Rooms</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-slate-400 hover:text-white"
                  onClick={() => setIsJoinDialogOpen(true)}
                >
                  <Users className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-1">
                {availablePublicRooms.slice(0, 5).map((room) => (
                  <div key={room.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm text-slate-400">
                    <Hash className="h-4 w-4 flex-shrink-0" />
                    <span className="truncate">{room.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <CreateRoomDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} userId={user.id} />
      <JoinRoomDialog
        open={isJoinDialogOpen}
        onOpenChange={setIsJoinDialogOpen}
        userId={user.id}
        availableRooms={availablePublicRooms}
      />
    </aside>
  )
}

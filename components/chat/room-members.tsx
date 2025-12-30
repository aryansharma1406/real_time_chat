"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

type Member = {
  user_id: string
  role: string
  profiles: {
    username: string
    status: string
  }
}

type RoomMembersProps = {
  roomId: string
}

export function RoomMembers({ roomId }: RoomMembersProps) {
  const [members, setMembers] = useState<Member[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    loadMembers()

    const channel = supabase
      .channel(`room-members:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_members",
          filter: `room_id=eq.${roomId}`,
        },
        () => {
          loadMembers()
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "profiles",
        },
        () => {
          loadMembers()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId])

  const loadMembers = async () => {
    try {
      const { data, error } = await supabase
        .from("room_members")
        .select(
          `
          user_id,
          role,
          profiles (
            username,
            status
          )
        `,
        )
        .eq("room_id", roomId)

      if (error) throw error
      setMembers(data || [])
    } catch (error) {
      console.error("Error loading members:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "online":
        return "bg-green-500"
      case "away":
        return "bg-yellow-500"
      default:
        return "bg-slate-500"
    }
  }

  const onlineMembers = members.filter((m) => m.profiles?.status === "online")
  const offlineMembers = members.filter((m) => m.profiles?.status !== "online")

  return (
    <aside className="w-64 border-l border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 p-4">
        <h3 className="text-sm font-semibold text-white">Members — {members.length}</h3>
      </div>
      <ScrollArea className="h-[calc(100vh-8rem)]">
        <div className="p-2">
          {onlineMembers.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Online — {onlineMembers.length}
              </p>
              <div className="space-y-1">
                {onlineMembers.map((member) => (
                  <div key={member.user_id} className="flex items-center gap-2 rounded px-2 py-1.5">
                    <div className="relative">
                      <Avatar className="h-8 w-8 border border-slate-700">
                        <AvatarFallback className="bg-blue-600 text-xs font-semibold text-white">
                          {getInitials(member.profiles?.username || "U")}
                        </AvatarFallback>
                      </Avatar>
                      <div
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-slate-900 ${getStatusColor(member.profiles?.status)}`}
                      />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate text-sm text-slate-200">{member.profiles?.username || "Unknown"}</p>
                      {member.role === "admin" && <p className="text-xs text-slate-500">Admin</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {offlineMembers.length > 0 && (
            <div>
              <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Offline — {offlineMembers.length}
              </p>
              <div className="space-y-1">
                {offlineMembers.map((member) => (
                  <div key={member.user_id} className="flex items-center gap-2 rounded px-2 py-1.5">
                    <div className="relative">
                      <Avatar className="h-8 w-8 border border-slate-700">
                        <AvatarFallback className="bg-slate-700 text-xs font-semibold text-slate-400">
                          {getInitials(member.profiles?.username || "U")}
                        </AvatarFallback>
                      </Avatar>
                      <div
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-slate-900 ${getStatusColor(member.profiles?.status)}`}
                      />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate text-sm text-slate-400">{member.profiles?.username || "Unknown"}</p>
                      {member.role === "admin" && <p className="text-xs text-slate-500">Admin</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>
    </aside>
  )
}

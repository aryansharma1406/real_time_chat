"use client"

import type { User } from "@supabase/supabase-js"
import { ChatSidebar } from "./chat-sidebar"
import { WelcomeScreen } from "./welcome-screen"
import { ChatRoom } from "./chat-room"
import { UserPresence } from "./user-presence"
import { useState } from "react"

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

type ChatLayoutProps = {
  user: User
  profile: Profile | null
  userRooms: Room[]
  publicRooms: Room[]
}

export function ChatLayout({ user, profile, userRooms, publicRooms }: ChatLayoutProps) {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null)

  const selectedRoom = userRooms.find((room) => room.id === selectedRoomId)

  return (
    <>
      <UserPresence userId={user.id} />
      <div className="flex h-screen bg-slate-900">
        <ChatSidebar
          user={user}
          profile={profile}
          userRooms={userRooms}
          publicRooms={publicRooms}
          selectedRoomId={selectedRoomId}
          onRoomSelect={setSelectedRoomId}
        />
        <main className="flex flex-1 flex-col">
          {selectedRoomId && selectedRoom ? (
            <ChatRoom roomId={selectedRoomId} roomName={selectedRoom.name} userId={user.id} profile={profile} />
          ) : (
            <WelcomeScreen username={profile?.username || user.email || "User"} />
          )}
        </main>
      </div>
    </>
  )
}

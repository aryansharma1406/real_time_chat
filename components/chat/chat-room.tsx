"use client"

import type React from "react"

import { useEffect, useState, useRef, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Hash, Send, Loader2, Users, Search, WifiOff, Wifi } from "lucide-react"
import { format, isToday, isYesterday } from "date-fns"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { RoomMembers } from "./room-members"
import { MessageReactions } from "./message-reactions"
import { TypingIndicator } from "./typing-indicator"

type Profile = {
  id: string
  username: string
  avatar_url: string | null
  status: string
}

type Message = {
  id: string
  content: string
  user_id: string
  created_at: string
  status: string
  message_type: string
  profiles: {
    username: string
  }
}

type ChatRoomProps = {
  roomId: string
  roomName: string
  userId: string
  profile: Profile | null
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮"]

export function ChatRoom({ roomId, roomName, userId, profile }: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showSearch, setShowSearch] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [isReconnecting, setIsReconnecting] = useState(false)
  const [typingUsers, setTypingUsers] = useState<string[]>([])

  const scrollRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()
  const channelRef = useRef<RealtimeChannel | null>(null)
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    loadMessages()
    setupRealtimeSubscription()
    markRoomAsRead()

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [roomId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleOnline = () => {
    setIsOnline(true)
    setIsReconnecting(true)
    setupRealtimeSubscription()
    loadMessages()
    setTimeout(() => setIsReconnecting(false), 1000)
  }

  const handleOffline = () => {
    setIsOnline(false)
  }

  const markRoomAsRead = async () => {
    try {
      await supabase.from("unread_messages").upsert({
        room_id: roomId,
        user_id: userId,
        unread_count: 0,
        updated_at: new Date().toISOString(),
      })
    } catch (error) {
      console.error("Error marking room as read:", error)
    }
  }

  const loadMessages = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from("messages")
        .select(
          `
          id,
          content,
          user_id,
          created_at,
          status,
          message_type,
          profiles (
            username
          )
        `,
        )
        .eq("room_id", roomId)
        .order("created_at", { ascending: true })
        .limit(100)

      if (error) throw error
      setMessages(data || [])
    } catch (error) {
      console.error("Error loading messages:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || isSending || !isOnline) return

    setIsSending(true)
    const messageContent = newMessage.trim()
    setNewMessage("")

    handleStopTyping()

    try {
      const { error } = await supabase.from("messages").insert({
        room_id: roomId,
        user_id: userId,
        content: messageContent,
        status: "sent",
        message_type: "user",
      })

      if (error) throw error

      await markRoomAsRead()
    } catch (error) {
      console.error("Error sending message:", error)
      setNewMessage(messageContent)
    } finally {
      setIsSending(false)
    }
  }

  const handleTyping = useCallback(() => {
    if (!profile?.username) return

    const sendTypingIndicator = async () => {
      await supabase.from("typing_indicators").upsert({
        room_id: roomId,
        user_id: userId,
        username: profile.username,
        created_at: new Date().toISOString(),
      })
    }

    sendTypingIndicator()

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    typingTimeoutRef.current = setTimeout(() => {
      handleStopTyping()
    }, 3000)
  }, [roomId, userId, profile?.username])

  const handleStopTyping = async () => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    await supabase.from("typing_indicators").delete().eq("room_id", roomId).eq("user_id", userId)
  }

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" })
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

  const getDateLabel = (date: Date) => {
    if (isToday(date)) return "Today"
    if (isYesterday(date)) return "Yesterday"
    return format(date, "MMMM d, yyyy")
  }

  const groupedMessages = messages.reduce(
    (groups, message) => {
      const date = new Date(message.created_at)
      const dateLabel = getDateLabel(date)

      if (!groups[dateLabel]) {
        groups[dateLabel] = []
      }
      groups[dateLabel].push(message)
      return groups
    },
    {} as Record<string, Message[]>,
  )

  const displayMessages = searchQuery
    ? Object.entries(groupedMessages).reduce(
        (acc, [date, msgs]) => {
          const filtered = msgs.filter(
            (m) =>
              m.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
              m.profiles?.username.toLowerCase().includes(searchQuery.toLowerCase()),
          )
          if (filtered.length > 0) {
            acc[date] = filtered
          }
          return acc
        },
        {} as Record<string, Message[]>,
      )
    : groupedMessages

  const setupRealtimeSubscription = () => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
    }

    const channel = supabase
      .channel(`room:${roomId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room_id=eq.${roomId}`,
        },
        async (payload) => {
          const { data: newMessageData } = await supabase
            .from("messages")
            .select(
              `
              id,
              content,
              user_id,
              created_at,
              status,
              message_type,
              profiles (
                username
              )
            `,
            )
            .eq("id", payload.new.id)
            .single()

          if (newMessageData) {
            setMessages((prev) => {
              if (prev.some((msg) => msg.id === newMessageData.id)) {
                return prev
              }
              return [...prev, newMessageData]
            })

            if (newMessageData.user_id !== userId) {
              markRoomAsRead()
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "typing_indicators",
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          const { data } = await supabase
            .from("typing_indicators")
            .select("username")
            .eq("room_id", roomId)
            .neq("user_id", userId)
            .gte("created_at", new Date(Date.now() - 5000).toISOString())

          setTypingUsers(data?.map((d) => d.username) || [])
        },
      )
      .subscribe()

    channelRef.current = channel
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
        <Hash className="h-5 w-5 text-slate-400" />
        <h2 className="text-lg font-semibold text-white">{roomName}</h2>
        <div className="ml-2">
          {isReconnecting ? (
            <span className="flex items-center gap-1 text-xs text-yellow-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              Reconnecting...
            </span>
          ) : !isOnline ? (
            <span className="flex items-center gap-1 text-xs text-red-400">
              <WifiOff className="h-3 w-3" />
              Offline
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <Wifi className="h-3 w-3" />
            </span>
          )}
        </div>
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowSearch(!showSearch)}
            className="text-slate-400 hover:text-white"
          >
            <Search className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowMembers(!showMembers)}
            className="text-slate-400 hover:text-white"
          >
            <Users className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {showSearch && (
        <div className="border-b border-slate-800 p-3">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search messages..."
            className="border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
          />
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <ScrollArea className="flex-1 px-6">
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : (
            <div className="space-y-6 py-4">
              {Object.keys(displayMessages).length === 0 ? (
                <div className="flex h-full items-center justify-center">
                  <p className="text-slate-400">
                    {searchQuery ? "No messages found" : "No messages yet. Start the conversation!"}
                  </p>
                </div>
              ) : (
                Object.entries(displayMessages).map(([dateLabel, msgs]) => (
                  <div key={dateLabel}>
                    <div className="relative mb-4">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-700"></div>
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-slate-950 px-3 text-xs text-slate-400">{dateLabel}</span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {msgs.map((message) => {
                        const isOwnMessage = message.user_id === userId
                        const isSystemMessage = message.message_type === "system"

                        if (isSystemMessage) {
                          return (
                            <div key={message.id} className="flex justify-center">
                              <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-400">
                                {message.content}
                              </span>
                            </div>
                          )
                        }

                        return (
                          <div key={message.id} className="group flex gap-3">
                            <Avatar className="h-8 w-8 border border-slate-700">
                              <AvatarFallback className="bg-blue-600 text-xs font-semibold text-white">
                                {getInitials(message.profiles?.username || "U")}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-baseline gap-2">
                                <span
                                  className={`text-sm font-medium ${isOwnMessage ? "text-blue-400" : "text-slate-200"}`}
                                >
                                  {message.profiles?.username || "Unknown"}
                                </span>
                                <span className="text-xs text-slate-500">
                                  {format(new Date(message.created_at), "h:mm a")}
                                </span>
                                {isOwnMessage && (
                                  <span className="text-xs text-slate-500">
                                    {message.status === "sending" && "⏳"}
                                    {message.status === "sent" && "✓"}
                                    {message.status === "delivered" && "✓✓"}
                                    {message.status === "read" && "✓✓"}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 text-sm text-slate-300">
                                {searchQuery && message.content.toLowerCase().includes(searchQuery.toLowerCase()) ? (
                                  <span
                                    dangerouslySetInnerHTML={{
                                      __html: message.content.replace(
                                        new RegExp(searchQuery, "gi"),
                                        (match) => `<mark class="bg-yellow-400 text-slate-900">${match}</mark>`,
                                      ),
                                    }}
                                  />
                                ) : (
                                  message.content
                                )}
                              </p>
                              <MessageReactions
                                messageId={message.id}
                                roomId={roomId}
                                userId={userId}
                                emojis={REACTION_EMOJIS}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))
              )}

              {typingUsers.length > 0 && <TypingIndicator usernames={typingUsers} />}

              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        {showMembers && <RoomMembers roomId={roomId} />}
      </div>

      <div className="border-t border-slate-800 p-4">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value)
              if (e.target.value) {
                handleTyping()
              } else {
                handleStopTyping()
              }
            }}
            placeholder={`Message #${roomName}`}
            className="flex-1 border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
            disabled={isSending || !isOnline}
          />
          <Button
            type="submit"
            size="icon"
            className="bg-blue-600 hover:bg-blue-700"
            disabled={isSending || !newMessage.trim() || !isOnline}
          >
            {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    </div>
  )
}

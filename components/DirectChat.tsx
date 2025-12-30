'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase, getConversationId } from '@/lib/supabase/client'

interface Message {
  id: string
  sender_id: string
  recipient_id: string
  content: string
  created_at: string
  read: boolean
}

interface ChatUser {
  id: string
  username: string
}

interface DirectChatProps {
  currentUser: ChatUser
  selectedUser: ChatUser
}

export default function DirectChat({ currentUser, selectedUser }: DirectChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const conversationId = getConversationId(currentUser.id, selectedUser.id)

  useEffect(() => {
    fetchMessages()
    markMessagesAsRead()

    // Subscribe to new messages
    const channel = supabase
      .channel(`direct-messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        (payload) => {
          setMessages((current) => [...current, payload.new as Message])
          scrollToBottom()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [conversationId])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  async function fetchMessages() {
    const { data, error } = await supabase
      .from('direct_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      setMessages(data)
    } else if (error) {
      console.error('Error fetching messages:', error)
    }
  }

  async function markMessagesAsRead() {
    await supabase
      .from('direct_messages')
      .update({ read: true })
      .eq('conversation_id', conversationId)
      .eq('recipient_id', currentUser.id)
      .eq('read', false)
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!newMessage.trim() || loading) return

    setLoading(true)

    const { error } = await supabase
      .from('direct_messages')
      .insert({
        conversation_id: conversationId,
        sender_id: currentUser.id,
        recipient_id: selectedUser.id,
        content: newMessage.trim(),
        read: false
      })

    if (!error) {
      setNewMessage('')
    } else {
      console.error('Error sending message:', error)
    }

    setLoading(false)
  }

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="flex flex-col h-full bg-gray-950">
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gray-900">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
            {selectedUser.username[0].toUpperCase()}
          </div>
          <h2 className="font-semibold text-lg text-white">{selectedUser.username}</h2>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender_id === currentUser.id ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] rounded-lg px-4 py-2 ${
                  msg.sender_id === currentUser.id
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-800 text-white rounded-bl-none'
                }`}
              >
                <p className="break-words">{msg.content}</p>
                <p className={`text-xs mt-1 ${
                  msg.sender_id === currentUser.id ? 'text-blue-200' : 'text-gray-400'
                }`}>
                  {new Date(msg.created_at).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 border-t border-gray-800 bg-gray-900">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={`Message ${selectedUser.username}...`}
            className="flex-1 px-4 py-2 bg-gray-800 text-white border border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !newMessage.trim()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? '...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  )
}
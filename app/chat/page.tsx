'use client'

import { useState, useEffect } from 'react'
import UsersList from '@/components/UsersList'
import DirectChat from '@/components/DirectChat'
import { supabase } from '@/lib/supabase/client'

interface User {
  id: string
  username: string
  status: string
}

export default function ChatPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCurrentUser()
  }, [])

  async function getCurrentUser() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()
        
        if (data) {
          setCurrentUser(data)
          // Update online status
          await supabase
            .from('profiles')
            .update({ status: 'online' })
            .eq('id', user.id)
        }
      }
    } catch (error) {
      console.error('Error getting current user:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-white">Loading...</div>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-950">
        <div className="text-white">Please log in to use chat</div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-950">
      {/* Sidebar */}
      <div className="w-80 border-r border-gray-800">
        <UsersList
          currentUserId={currentUser.id}
          onSelectUser={setSelectedUser}
          selectedUserId={selectedUser?.id}
        />
      </div>

      {/* Chat Area */}
      <div className="flex-1">
        {selectedUser ? (
          <DirectChat
            currentUser={currentUser}
            selectedUser={selectedUser}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <div className="text-6xl mb-4">💬</div>
            <h2 className="text-2xl font-semibold mb-2 text-white">Welcome back, {currentUser.username}</h2>
            <p>Select a user from the sidebar to start chatting</p>
          </div>
        )}
      </div>
    </div>
  )
}
'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase/client'

interface User {
  id: string
  username: string
  status: string
  avatar_url?: string
}

interface UsersListProps {
  currentUserId: string
  onSelectUser: (user: User) => void
  selectedUserId?: string
}

export default function UsersList({ currentUserId, onSelectUser, selectedUserId }: UsersListProps) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUsers()
    
    // Subscribe to user status changes
    const channel = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => fetchUsers()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [currentUserId])

  async function fetchUsers() {
    setLoading(true)
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, status, avatar_url')
      .neq('id', currentUserId)
      .order('username')

    if (!error && data) {
      setUsers(data)
    }
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-gray-400">Loading users...</div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-gray-900">
      <div className="p-4 border-b border-gray-800">
        <h2 className="text-lg font-semibold text-white">Messages</h2>
      </div>
      <div className="divide-y divide-gray-800">
        {users.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            No users found
          </div>
        ) : (
          users.map((user) => (
            <button
              key={user.id}
              onClick={() => onSelectUser(user)}
              className={`w-full p-4 flex items-center gap-3 hover:bg-gray-800 transition-colors ${
                selectedUserId === user.id ? 'bg-gray-800' : ''
              }`}
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                  {user.username[0].toUpperCase()}
                </div>
                {user.status === 'online' && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-900" />
                )}
              </div>
              <div className="flex-1 text-left">
                <div className="font-medium text-white">{user.username}</div>
                <div className="text-sm text-gray-400">
                  {user.status === 'online' ? 'Online' : 'Offline'}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  )
}
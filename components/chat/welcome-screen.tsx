import { MessageCircle } from "lucide-react"

type WelcomeScreenProps = {
  username: string
}

export function WelcomeScreen({ username }: WelcomeScreenProps) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-600/10">
          <MessageCircle className="h-8 w-8 text-blue-400" />
        </div>
        <h2 className="text-2xl font-bold text-white">Welcome back, {username}</h2>
        <p className="mt-2 text-slate-400">Select a room from the sidebar to start chatting</p>
      </div>
    </div>
  )
}

import { Button } from "@/components/ui/button"
import Link from "next/link"
import { MessageCircle, Users, Zap } from "lucide-react"

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <header className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-blue-400" />
            <span className="text-xl font-bold text-white">ChatApp</span>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="ghost" className="text-slate-300 hover:text-white">
              <Link href="/auth/login">Sign in</Link>
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link href="/auth/sign-up">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="container mx-auto px-4 py-24">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-5xl font-bold tracking-tight text-white sm:text-6xl">
              Real-time chat made simple
            </h1>
            <p className="mt-6 text-pretty text-lg leading-8 text-slate-300">
              Connect with friends, create chat rooms, and have private conversations. Experience instant messaging with
              a modern, intuitive interface.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700">
                <Link href="/auth/sign-up">Start chatting</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white bg-transparent"
              >
                <Link href="/auth/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="container mx-auto px-4 py-24">
          <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-3">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/10">
                <Zap className="h-6 w-6 text-blue-400" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">Real-time messaging</h3>
              <p className="mt-2 text-sm text-slate-400">Messages appear instantly with WebSocket technology</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/10">
                <Users className="h-6 w-6 text-blue-400" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">Chat rooms</h3>
              <p className="mt-2 text-sm text-slate-400">Create or join public and private chat rooms</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600/10">
                <MessageCircle className="h-6 w-6 text-blue-400" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">Direct messages</h3>
              <p className="mt-2 text-sm text-slate-400">Have private one-on-one conversations</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-700/50 bg-slate-900/50 backdrop-blur">
        <div className="container mx-auto px-4 py-6 text-center text-sm text-slate-400">
          Built with Next.js and Supabase
        </div>
      </footer>
    </div>
  )
}

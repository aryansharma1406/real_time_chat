"use client"

type TypingIndicatorProps = {
  usernames: string[]
}

export function TypingIndicator({ usernames }: TypingIndicatorProps) {
  if (usernames.length === 0) return null

  const text =
    usernames.length === 1
      ? `${usernames[0]} is typing...`
      : usernames.length === 2
        ? `${usernames[0]} and ${usernames[1]} are typing...`
        : `${usernames[0]} and ${usernames.length - 1} others are typing...`

  return (
    <div className="flex items-center gap-2 text-sm text-slate-400">
      <div className="flex gap-1">
        <span className="animate-bounce" style={{ animationDelay: "0ms" }}>
          ●
        </span>
        <span className="animate-bounce" style={{ animationDelay: "150ms" }}>
          ●
        </span>
        <span className="animate-bounce" style={{ animationDelay: "300ms" }}>
          ●
        </span>
      </div>
      <span>{text}</span>
    </div>
  )
}

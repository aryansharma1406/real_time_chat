-- Add message delivery status
alter table public.messages 
add column if not exists status text default 'sent' check (status in ('sending', 'sent', 'delivered', 'read'));

-- Add message type for system messages
alter table public.messages
add column if not exists message_type text default 'user' check (message_type in ('user', 'system'));

-- Create message_reactions table
create table if not exists public.message_reactions (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.messages(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  emoji text not null,
  created_at timestamptz default now(),
  unique(message_id, user_id, emoji)
);

-- Create typing_indicators table
create table if not exists public.typing_indicators (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.chat_rooms(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  username text not null,
  created_at timestamptz default now(),
  unique(room_id, user_id)
);

-- Create read_receipts table
create table if not exists public.read_receipts (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references public.messages(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  read_at timestamptz default now(),
  unique(message_id, user_id)
);

-- Create unread_messages tracking
create table if not exists public.unread_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references public.chat_rooms(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  last_read_message_id uuid references public.messages(id) on delete set null,
  unread_count integer default 0,
  updated_at timestamptz default now(),
  unique(room_id, user_id)
);

-- Create indexes for performance
create index if not exists idx_message_reactions_message_id on public.message_reactions(message_id);
create index if not exists idx_typing_indicators_room_id on public.typing_indicators(room_id);
create index if not exists idx_read_receipts_message_id on public.read_receipts(message_id);
create index if not exists idx_unread_messages_user_room on public.unread_messages(user_id, room_id);

-- Function to clean up old typing indicators (older than 5 seconds)
create or replace function clean_old_typing_indicators()
returns void as $$
begin
  delete from public.typing_indicators 
  where created_at < now() - interval '5 seconds';
end;
$$ language plpgsql security definer;

-- Function to update unread message count
create or replace function update_unread_count()
returns trigger as $$
begin
  -- Increment unread count for all room members except the sender
  insert into public.unread_messages (room_id, user_id, unread_count)
  select NEW.room_id, rm.user_id, 1
  from public.room_members rm
  where rm.room_id = NEW.room_id 
    and rm.user_id != NEW.user_id
  on conflict (room_id, user_id) 
  do update set 
    unread_count = public.unread_messages.unread_count + 1,
    updated_at = now();
    
  return NEW;
end;
$$ language plpgsql security definer;

-- Create trigger for unread messages
drop trigger if exists on_message_insert on public.messages;
create trigger on_message_insert
  after insert on public.messages
  for each row
  execute function update_unread_count();

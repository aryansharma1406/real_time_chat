-- Enable Row Level Security on all tables
alter table public.profiles enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.messages enable row level security;
alter table public.direct_messages enable row level security;

-- Profiles policies: users can view all profiles, but only update their own
create policy "profiles_select_all"
  on public.profiles for select
  using (true);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- Chat rooms policies: users can view all non-private rooms or rooms they're members of
create policy "chat_rooms_select"
  on public.chat_rooms for select
  using (
    not is_private or 
    exists (
      select 1 from public.room_members 
      where room_members.room_id = chat_rooms.id 
      and room_members.user_id = auth.uid()
    )
  );

create policy "chat_rooms_insert"
  on public.chat_rooms for insert
  with check (auth.uid() = created_by);

create policy "chat_rooms_update"
  on public.chat_rooms for update
  using (
    created_by = auth.uid() or
    exists (
      select 1 from public.room_members 
      where room_members.room_id = chat_rooms.id 
      and room_members.user_id = auth.uid()
      and room_members.role = 'admin'
    )
  );

-- Room members policies: users can only see members of rooms they belong to
create policy "room_members_select"
  on public.room_members for select
  using (
    exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id 
      and rm.user_id = auth.uid()
    )
  );

create policy "room_members_insert"
  on public.room_members for insert
  with check (
    exists (
      select 1 from public.chat_rooms 
      where chat_rooms.id = room_id 
      and chat_rooms.created_by = auth.uid()
    ) or
    exists (
      select 1 from public.room_members 
      where room_members.room_id = room_id 
      and room_members.user_id = auth.uid()
      and room_members.role = 'admin'
    )
  );

create policy "room_members_delete"
  on public.room_members for delete
  using (
    user_id = auth.uid() or
    exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id 
      and rm.user_id = auth.uid()
      and rm.role = 'admin'
    )
  );

-- Messages policies: users can only view messages in rooms they're members of
create policy "messages_select"
  on public.messages for select
  using (
    exists (
      select 1 from public.room_members 
      where room_members.room_id = messages.room_id 
      and room_members.user_id = auth.uid()
    )
  );

create policy "messages_insert"
  on public.messages for insert
  with check (
    auth.uid() = user_id and
    exists (
      select 1 from public.room_members 
      where room_members.room_id = messages.room_id 
      and room_members.user_id = auth.uid()
    )
  );

create policy "messages_update"
  on public.messages for update
  using (auth.uid() = user_id);

create policy "messages_delete"
  on public.messages for delete
  using (auth.uid() = user_id);

-- Direct messages policies: users can only see their own conversations
create policy "direct_messages_select"
  on public.direct_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

create policy "direct_messages_insert"
  on public.direct_messages for insert
  with check (auth.uid() = sender_id);

create policy "direct_messages_update"
  on public.direct_messages for update
  using (auth.uid() = recipient_id);

create policy "direct_messages_delete"
  on public.direct_messages for delete
  using (auth.uid() = sender_id);

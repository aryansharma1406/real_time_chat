-- Insert a general chat room that all users can join
insert into public.chat_rooms (id, name, description, is_private, created_by)
values (
  '00000000-0000-0000-0000-000000000001',
  'General',
  'Welcome to the general chat room!',
  false,
  null
)
on conflict (id) do nothing;

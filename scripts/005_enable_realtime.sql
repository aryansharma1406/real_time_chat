-- Enable real-time for messages table
alter publication supabase_realtime add table messages;

-- Enable real-time for room_members table to track membership changes
alter publication supabase_realtime add table room_members;

-- Enable real-time for profiles table to track presence changes
alter publication supabase_realtime add table profiles;

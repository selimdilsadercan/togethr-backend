import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://pdhpykvhwjdyjuwluyme.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBkaHB5a3Zod2pkeWp1d2x1eW1lIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyNzE1NDAsImV4cCI6MjA4MDg0NzU0MH0.A_CYVZ7RTnC1z3LtYK9l6u8lEAmHdNxBczjflZ2ynGQ'

export const supabase = createClient(supabaseUrl, supabaseKey)
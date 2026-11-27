import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://teyebsgntmzdohyfdnjz.supabase.co'
const supabaseKey = 'sb_publishable_3I3mnJxTXLwmLuH_GUwrww_ASMsGH1j'

export const supabase = createClient(supabaseUrl, supabaseKey)
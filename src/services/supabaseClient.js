import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

console.log('Supabase URL:', supabaseUrl ? '✅ Configurado' : '❌ NO configurado')
console.log('Supabase Key:', supabaseAnonKey ? '✅ Configurado' : '❌ NO configurado')

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('⚠️ ERROR: Faltan las credenciales de Supabase')
  console.error('Asegúrate de tener el archivo .env con:')
  console.error('VITE_SUPABASE_URL=tu_url')
  console.error('VITE_SUPABASE_ANON_KEY=tu_key')
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '', {
  auth: {
    persistSession: true,
    autoRefreshToken: true
  }
})
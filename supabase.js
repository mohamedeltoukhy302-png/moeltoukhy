
// Supabase Configuration (Global Scope)
// Uses the 'supabase' global variable from the CDN script

const SUPABASE_URL = 'https://wbedyoplbumlmandtuhf.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndiZWR5b3BsYnVtbG1hbmR0dWhmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0MDE1MDAsImV4cCI6MjA4Njk3NzUwMH0.irgiKaFZzMEYd0PWx7R_V2SI3qzIsRGrPVsfLhl7qTE'

// Initialize and attach to window
window.sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

console.log('Supabase Initialized:', window.sb)

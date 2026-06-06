import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://rpdgxrnkprafwrnzmyjy.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJwZGd4cm5rcHJhZndybnpteWp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA3MTUzODIsImV4cCI6MjA5NjI5MTM4Mn0.W3ajQom4uXYg1KeYXpZb5Lk9DenyJZqq98hKLXwhRkE'

export const supabase = createClient(supabaseUrl, supabaseKey)

const DEVICE_ID_KEY = 'redx-device-id'

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_ID_KEY, id)
  }
  return id
}

export function setDeviceId(id: string) {
  localStorage.setItem(DEVICE_ID_KEY, id)
}

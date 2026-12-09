import { PK_CITIES } from '../data/cities'

// Small display helpers shared by Browse and Vacancy Details.

const GENDER_LABEL = { any: 'Any gender', male: 'Male', female: 'Female' }

// 'male' -> 'Male', 'any' -> 'Any gender'
export const genderLabel = (g) => GENDER_LABEL[g] || 'Any gender'

// A bare number like '15000' becomes 'PKR 15,000'. Anything with words stays as the director wrote it.
export function formatPay(pay) {
  if (!pay) return ''
  const text = String(pay).trim()
  if (/^\d[\d,]*$/.test(text)) return `PKR ${Number(text.replace(/,/g, '')).toLocaleString('en-US')}`
  return text
}

// Compare city names without caring about capitals or extra spaces
export const sameCity = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()

// 'karachi ' -> 'Karachi' (the spelling from the city list), other text stays as typed
export const cityName = (city) => PK_CITIES.find((c) => sameCity(c, city)) || String(city || '').trim()

// Whole days until a deadline (99 when there is none)
export const daysLeft = (d) => (d ? Math.ceil((new Date(d) - new Date()) / 86400000) : 99)

// 'Closes in 9 days', 'Closes tomorrow', 'Closes today', 'Deadline passed'
export function closesIn(deadline) {
  if (!deadline) return 'Open deadline'
  const days = daysLeft(deadline)
  if (days < 0) return 'Deadline passed'
  if (days === 0) return 'Closes today'
  return days === 1 ? 'Closes tomorrow' : `Closes in ${days} days`
}

// 'Age 19–25', 'Age 18+', 'Up to 30', or '' when no ages were given
export function ageRange(min, max) {
  if (min == null && max == null) return ''
  if (min != null && max != null) return `Age ${min}–${max}`
  return min != null ? `Age ${min}+` : `Up to ${max}`
}

// '3001234567' -> '+92 300 1234567'
export function formatPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (d.length === 10) return `+92 ${d.slice(0, 3)} ${d.slice(3)}`
  return phone || ''
}

// '2026-12-17T00:00:00Z' -> 'Dec 17, 2026'
export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : ''

// 'Tasleem Ahmad' -> 'TA'
export const initialsOf = (name) =>
  (name || '?').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
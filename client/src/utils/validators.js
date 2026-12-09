const BLOCKED_DOMAINS = [
  'example.com', 'example.org', 'example.net',
  'test.com', 'domain.com', 'email.com', 'fake.com', 'abc.com',
]

export function isValidEmail(raw) {
  const email = raw.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) return false
  if (email.includes('..')) return false
  const domain = email.split('@')[1]
  return !BLOCKED_DOMAINS.includes(domain)
}

// Accepts 3001234567, 0300 1234567, +92 300 1234567 and returns the 10 digits
export function normalizePkPhone(raw) {
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('92')) d = d.slice(2)
  if (d.startsWith('0')) d = d.slice(1)
  return d
}

// Pakistani mobile: starts with 3, second digit 0 to 4, 10 digits total
export const isValidPkPhone = (raw) => /^3[0-4]\d{8}$/.test(normalizePkPhone(raw))

// Names: letters only (any language), with spaces, apostrophes, hyphens or dots between words. No digits.
export const isValidName = (raw) => /^[\p{L}\p{M}][\p{L}\p{M} '.\-]*$/u.test(raw.trim())
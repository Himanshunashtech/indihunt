/**
 * Production-grade Cookie Storage Adapter for Supabase Authentication
 * 
 * Ensures session tokens and PKCE verifiers are securely stored in browser cookies
 * with automatic chunking support for payloads exceeding 3000 characters (browser 4KB cookie limit).
 */

const CHUNK_SIZE = 3000
const MAX_CHUNKS = 10
const DEFAULT_MAX_AGE_DAYS = 365

function isSecureContext(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'https:'
}

/**
 * Low-level write to document.cookie
 */
export function setRawCookie(name: string, value: string, maxAgeDays = DEFAULT_MAX_AGE_DAYS): void {
  if (typeof document === 'undefined') return
  const secure = isSecureContext() ? '; Secure' : ''
  const maxAge = maxAgeDays * 24 * 60 * 60
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax${secure}`
}

/**
 * Low-level read from document.cookie
 */
export function getRawCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const prefix = `${encodeURIComponent(name)}=`
  const cookies = document.cookie ? document.cookie.split('; ') : []
  for (const c of cookies) {
    if (c.startsWith(prefix)) {
      const rawVal = c.slice(prefix.length)
      try {
        return decodeURIComponent(rawVal)
      } catch {
        return rawVal
      }
    }
  }
  return null
}

/**
 * Low-level delete from document.cookie
 */
export function deleteRawCookie(name: string): void {
  if (typeof document === 'undefined') return
  const secure = isSecureContext() ? '; Secure' : ''
  document.cookie = `${encodeURIComponent(name)}=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secure}`
}

/**
 * High-level Cookie Storage Implementation adhering to Supabase's SupportedStorage interface
 */
export const cookieStorage = {
  getItem: (key: string): string | null => {
    if (typeof document === 'undefined') return null

    const mainVal = getRawCookie(key)

    // Check if the value is chunked
    if (mainVal && mainVal.startsWith('chunked:')) {
      const chunkCount = parseInt(mainVal.replace('chunked:', ''), 10)
      if (!isNaN(chunkCount) && chunkCount > 0) {
        let combined = ''
        for (let i = 0; i < chunkCount; i++) {
          const chunk = getRawCookie(`${key}.${i}`)
          if (chunk !== null) {
            combined += chunk
          }
        }
        return combined || null
      }
    }

    // Graceful fallback: check if first chunk exists even without header
    if (!mainVal) {
      const firstChunk = getRawCookie(`${key}.0`)
      if (firstChunk !== null) {
        let combined = ''
        for (let i = 0; i < MAX_CHUNKS; i++) {
          const chunk = getRawCookie(`${key}.${i}`)
          if (chunk === null) break
          combined += chunk
        }
        return combined || null
      }
    }

    return mainVal
  },

  setItem: (key: string, value: string): void => {
    if (typeof document === 'undefined') return

    // Clean up any existing chunks first to prevent stale residue
    for (let i = 0; i < MAX_CHUNKS; i++) {
      deleteRawCookie(`${key}.${i}`)
    }

    if (value.length <= CHUNK_SIZE) {
      setRawCookie(key, value)
    } else {
      // Chunking for large payloads (JWT with extensive claims or user metadata)
      const chunkCount = Math.ceil(value.length / CHUNK_SIZE)
      for (let i = 0; i < chunkCount; i++) {
        const chunk = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE)
        setRawCookie(`${key}.${i}`, chunk)
      }
      setRawCookie(key, `chunked:${chunkCount}`)
    }

    // Also sync to localStorage as secondary backup if available
    try {
      localStorage.setItem(key, value)
    } catch {
      // Ignore quota or disabled errors
    }
  },

  removeItem: (key: string): void => {
    if (typeof document === 'undefined') return

    deleteRawCookie(key)
    for (let i = 0; i < MAX_CHUNKS; i++) {
      deleteRawCookie(`${key}.${i}`)
    }

    try {
      localStorage.removeItem(key)
    } catch {
      // Ignore
    }
  },
}

export default cookieStorage

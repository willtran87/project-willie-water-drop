// Some browsers keep nothing, such as in a private window or once they are full. The game then remembers until the page is closed.
const unkept = new Map<string, string>()

export function load(key: string): string | null {
  const value = unkept.get(key)
  if (value !== undefined) return value
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function save(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
    unkept.delete(key)
  } catch {
    unkept.set(key, value)
  }
}

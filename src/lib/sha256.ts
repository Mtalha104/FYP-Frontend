export async function sha256File(f: File): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', await f.arrayBuffer())
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

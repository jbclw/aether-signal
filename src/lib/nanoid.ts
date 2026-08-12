/** 极简 ID 生成器（crypto 优先，回退 Math.random） */
export function nanoid(size = 12): string {
  const alphabet = 'useof-0123456789ABCDEF'
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    const bytes = crypto.getRandomValues(new Uint8Array(size))
    let id = ''
    for (let i = 0; i < size; i++) id += alphabet[bytes[i] % alphabet.length]
    return id
  }
  let id = ''
  for (let i = 0; i < size; i++) id += alphabet[Math.floor(Math.random() * alphabet.length)]
  return id
}

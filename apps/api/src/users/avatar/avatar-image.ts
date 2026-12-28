export const maxAvatarBytes = 2 * 1024 * 1024
export const avatarSelect = { select: { id: true } } as const

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const jpegSignature = Buffer.from([0xff, 0xd8, 0xff])

export function detectAvatarType(data: Buffer): string | null {
  if (data.subarray(0, 8).equals(pngSignature)) return 'image/png'
  if (data.subarray(0, 3).equals(jpegSignature)) return 'image/jpeg'
  if (data.toString('latin1', 0, 4) === 'RIFF' && data.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp'
  }
  return null
}

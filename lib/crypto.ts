import { createCipheriv, createDecipheriv, randomBytes } from 'crypto'
import { config } from '@/lib/config'

const ALGORITHM = 'aes-256-gcm'
const IV_LENGTH = 12 // 96-bit IV for GCM
const TAG_LENGTH = 16 // 128-bit auth tag

export function encrypt(plaintext: string): string {
    const keyStr = config.calendar.encryptionKey
    if (!keyStr || keyStr.length !== 64) {
        throw new Error('[crypto] CALENDAR_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)')
    }
    const key = Buffer.from(keyStr, 'hex')
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipheriv(ALGORITHM, key, iv)
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
    const tag = cipher.getAuthTag()
    // Return: iv(hex) + ':' + tag(hex) + ':' + ciphertext(hex)
    return [iv.toString('hex'), tag.toString('hex'), encrypted.toString('hex')].join(':')
}

export function decrypt(ciphertext: string): string {
    const [ivHex, tagHex, encHex] = ciphertext.split(':')
    if (!ivHex || !tagHex || !encHex) {
        throw new Error('[crypto] Invalid ciphertext format')
    }
    const keyStr = config.calendar.encryptionKey
    if (!keyStr || keyStr.length !== 64) {
        throw new Error('[crypto] CALENDAR_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)')
    }
    const key = Buffer.from(keyStr, 'hex')
    const iv = Buffer.from(ivHex, 'hex')
    const tag = Buffer.from(tagHex, 'hex')
    const enc = Buffer.from(encHex, 'hex')
    const decipher = createDecipheriv(ALGORITHM, key, iv)
    decipher.setAuthTag(tag)
    return decipher.update(enc) + decipher.final('utf8')
}

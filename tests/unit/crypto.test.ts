import { describe, it, expect } from 'vitest'
import { encrypt, decrypt } from '@/lib/crypto'

describe('Crypto Utilities Unit Tests', () => {
    it('should encrypt and decrypt a string correctly using AES-256-GCM', () => {
        const secret = 'some-very-secret-token-123'
        const encrypted = encrypt(secret)

        expect(encrypted).not.toBe(secret)
        expect(encrypted.length).toBeGreaterThan(0)

        const decrypted = decrypt(encrypted)
        expect(decrypted).toBe(secret)
    })

    it('should result in different ciphertexts for the same plaintext (due to unique IVs)', () => {
        const secret = 'identically'
        const enc1 = encrypt(secret)
        const enc2 = encrypt(secret)

        expect(enc1).not.toBe(enc2)
    })
})

import { ValidationUtility } from '../ValidationUtility'

// Covers only the pure, synchronous methods; the async ones hit edge functions.

describe('ValidationUtility', () => {
    describe('isVIN', () => {
        it('accepts a valid 17-character VIN', () => {
            expect(ValidationUtility.isVIN('1HGBH41JXMN109186')).toBe(true)
        })

        it('rejects VINs shorter than 17 characters', () => {
            expect(ValidationUtility.isVIN('1HGBH41JX')).toBe(false)
        })

        it('rejects VINs longer than 17 characters', () => {
            expect(ValidationUtility.isVIN('1HGBH41JXMN1091861')).toBe(false)
        })

        it('rejects VINs containing I, O, or Q', () => {
            expect(ValidationUtility.isVIN('1HGBH41IXMN109186')).toBe(false)
            expect(ValidationUtility.isVIN('1HGBH41OXMN109186')).toBe(false)
            expect(ValidationUtility.isVIN('1HGBH41QXMN109186')).toBe(false)
        })

        it('rejects non-alphanumeric characters', () => {
            expect(ValidationUtility.isVIN('1HGBH41J-MN10918')).toBe(false)
        })

        it('rejects placeholder values like NEED or UNKNOWN', () => {
            expect(ValidationUtility.isVIN('NEEDXXXXXXXXXXX17')).toBe(false)
            expect(ValidationUtility.isVIN('UNKNOWNXXXXXXXXXX')).toBe(false)
        })

        it('rejects a single repeated character', () => {
            expect(ValidationUtility.isVIN('11111111111111111')).toBe(false)
            expect(ValidationUtility.isVIN('AAAAAAAAAAAAAAAAA')).toBe(false)
        })

        it('rejects non-string input', () => {
            expect(ValidationUtility.isVIN(null)).toBe(false)
            expect(ValidationUtility.isVIN(undefined)).toBe(false)
            expect(ValidationUtility.isVIN(12345)).toBe(false)
        })

        it('trims whitespace and normalizes case', () => {
            expect(ValidationUtility.isVIN(' 1hgbh41jxmn109186 ')).toBe(true)
        })
    })

    describe('explainVIN', () => {
        it('returns valid:true for a correct VIN', () => {
            const result = ValidationUtility.explainVIN('1HGBH41JXMN109186')
            expect(result.valid).toBe(true)
            expect(result.reasons).toHaveLength(0)
        })

        it('returns reasons for a non-string input', () => {
            const result = ValidationUtility.explainVIN(42)
            expect(result.valid).toBe(false)
            expect(result.reasons).toContain('VIN must be a string')
        })

        it('returns reasons for wrong length', () => {
            const result = ValidationUtility.explainVIN('ABC123')
            expect(result.valid).toBe(false)
            expect(result.reasons).toContain('VIN must be exactly 17 characters')
        })

        it('flags forbidden characters I, O, Q', () => {
            const result = ValidationUtility.explainVIN('1HGBH41IXMN10918')
            expect(result.reasons).toContain('VIN cannot contain the letters I, O, or Q')
        })
    })

    describe('isUUID', () => {
        it('accepts a valid lowercase UUID', () => {
            expect(ValidationUtility.isUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
        })

        it('accepts uppercase UUIDs', () => {
            expect(ValidationUtility.isUUID('550E8400-E29B-41D4-A716-446655440000')).toBe(true)
        })

        it('rejects malformed UUIDs', () => {
            expect(ValidationUtility.isUUID('not-a-uuid')).toBe(false)
            expect(ValidationUtility.isUUID('')).toBe(false)
            expect(ValidationUtility.isUUID('550e8400e29b41d4a716446655440000')).toBe(false)
        })
    })

    describe('requireUUID', () => {
        it('returns the UUID when valid', () => {
            const uuid = '550e8400-e29b-41d4-a716-446655440000'
            expect(ValidationUtility.requireUUID(uuid)).toBe(uuid)
        })

        it('throws on invalid UUID', () => {
            expect(() => ValidationUtility.requireUUID('bad')).toThrow('Invalid id')
        })
    })

    /* `serverStrength` is copied from `supabase/functions/_shared/utils/AuthUtility.ts`, so a
     * change to either copy fails here instead of on a user's save. */
    describe('passwordStrength', () => {
        const SERVER_SPECIAL = /[!@#$%^&*(),.?":{}|<>]/

        function serverStrength(password) {
            if (!password || password.length < 10) return 'weak'
            let score = 0
            if (password.length >= 10) score++
            if (password.length >= 12) score++
            if (password.length >= 16) score++
            if (/[A-Z]/.test(password)) score++
            if (/[a-z]/.test(password)) score++
            if (/[0-9]/.test(password)) score++
            if (SERVER_SPECIAL.test(password)) score++
            return score < 4 ? 'weak' : score < 5 ? 'medium' : 'strong'
        }

        const cases = [
            '',
            'short',
            'password',
            'password12',
            'Password12',
            'Password123!',
            'Str0ng!Passphrase',
            'Abcdefghij-',
            'Abcdefghij_',
            'Abcdefghij+',
            'Abcdefghij=',
            'Abcdefghij[]',
            "Abcdefghij'",
            'Abcdefghij~',
            'Abcdefghij!',
            'abcdefghijklmnop',
            'aaaaaaaaaaaaaaaaaaaa'
        ]

        it('agrees with the server rule on every case', () => {
            cases.forEach((password) => {
                expect([password, ValidationUtility.passwordStrength(password)]).toEqual([
                    password,
                    serverStrength(password)
                ])
            })
        })

        it('does not credit a symbol the server ignores', () => {
            // 11 chars, upper and lower, and a dash the server scores nothing
            // for: three points, which is weak on both sides.
            expect(ValidationUtility.passwordStrength('Abcdefghij-')).toBe('weak')
            // The same password with a symbol the server does count clears it.
            expect(ValidationUtility.passwordStrength('Abcdefghij!')).toBe('medium')
        })

        it('treats anything under ten characters as weak', () => {
            expect(ValidationUtility.passwordStrength('Aa1!Aa1!A')).toBe('weak')
        })
    })

    describe('compareVINs', () => {
        it('sorts VINs with numeric segments naturally', () => {
            const vins = ['MIX10', 'MIX2', 'MIX1', 'MIX20']
            const sorted = vins.sort((a, b) => ValidationUtility.compareVINs(a, b))
            expect(sorted).toEqual(['MIX1', 'MIX2', 'MIX10', 'MIX20'])
        })

        it('returns 0 for equal VINs', () => {
            expect(ValidationUtility.compareVINs('ABC123', 'abc123')).toBe(0)
        })

        it('handles null/empty gracefully', () => {
            expect(ValidationUtility.compareVINs(null, 'A')).toBe(1)
            expect(ValidationUtility.compareVINs('A', null)).toBe(-1)
            expect(ValidationUtility.compareVINs(null, null)).toBe(0)
        })
    })
})

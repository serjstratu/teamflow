import { describe, expect, it } from 'vitest'

import { isChangePasswordDto } from './change-password.dto.js'

describe('isChangePasswordDto', () => {
    it('accepts valid change password payload', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
                newPassword: 'new-password',
            }),
        ).toBe(true)
    })

    it('rejects null', () => {
        expect(isChangePasswordDto(null)).toBe(false)
    })

    it('rejects undefined', () => {
        expect(isChangePasswordDto(undefined)).toBe(false)
    })

    it('rejects non-object values', () => {
        expect(isChangePasswordDto('password')).toBe(false)
        expect(isChangePasswordDto(123)).toBe(false)
        expect(isChangePasswordDto(true)).toBe(false)
    })

    it('rejects arrays', () => {
        expect(isChangePasswordDto([])).toBe(false)
    })

    it('rejects missing currentPassword', () => {
        expect(
            isChangePasswordDto({
                newPassword: 'new-password',
            }),
        ).toBe(false)
    })

    it('rejects missing newPassword', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
            }),
        ).toBe(false)
    })

    it('rejects empty currentPassword', () => {
        expect(
            isChangePasswordDto({
                currentPassword: '',
                newPassword: 'new-password',
            }),
        ).toBe(false)
    })

    it('rejects currentPassword longer than 4096 characters', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'a'.repeat(4097),
                newPassword: 'new-password',
            }),
        ).toBe(false)
    })

    it('rejects newPassword shorter than 8 characters', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
                newPassword: '1234567',
            }),
        ).toBe(false)
    })

    it('accepts newPassword with exactly 8 characters', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
                newPassword: '12345678',
            }),
        ).toBe(true)
    })

    it('rejects newPassword longer than 1024 characters', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
                newPassword: 'a'.repeat(1025),
            }),
        ).toBe(false)
    })

    it('rejects additional properties', () => {
        expect(
            isChangePasswordDto({
                currentPassword: 'old-password',
                newPassword: 'new-password',
                confirmPassword: 'new-password',
            }),
        ).toBe(false)
    })

    it('rejects empty objects', () => {
        expect(isChangePasswordDto({})).toBe(false)
    })
})
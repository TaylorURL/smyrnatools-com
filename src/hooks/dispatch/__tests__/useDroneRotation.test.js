import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { UserService } from '../../../services/users/UserService'
import useDroneRotation from '../useDroneRotation'

vi.mock('../../../services/auth/SessionService', () => ({ getSessionUserId: () => 'person' }))
vi.mock('../../../services/users/UserService', () => ({
    UserService: { getUserPlant: vi.fn(), getUserRoles: vi.fn() }
}))

const CODES = ['401', '403', '405']
const signIn = (role, plant) => {
    UserService.getUserRoles.mockResolvedValue([{ name: role }])
    UserService.getUserPlant.mockResolvedValue(plant)
}
const open = async () => {
    const { result } = renderHook(() => useDroneRotation(CODES))
    await waitFor(() => expect(result.current.ready).toBe(true))
    return result
}

describe('useDroneRotation', () => {
    beforeEach(() => localStorage.clear())

    it('holds a plant manager on their own plant', async () => {
        signIn('Plant Manager', '405')
        const { code, playing } = (await open()).current
        expect({ code, playing }).toEqual({ code: '405', playing: false })
    })

    it('opens a plant that shares a yard on the row for both', async () => {
        signIn('Plant Manager', '404')
        expect((await open()).current.code).toBe('403')
    })

    it('rotates through the plants for everyone else, and stops on one they pick', async () => {
        signIn('Dispatcher', '405')
        const view = await open()
        expect(view.current).toMatchObject({ code: '401', next: '403', playing: true })
        act(() => view.current.go('405'))
        expect(view.current).toMatchObject({ code: '405', playing: false })
    })

    it('waits on a plant while someone has hold of it, then gives it its full time', async () => {
        signIn('Dispatcher', '405')
        const view = await open()
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
        act(() => view.current.hold(true))
        act(() => vi.advanceTimersByTime(60000))
        expect(view.current.code).toBe('401')
        act(() => view.current.hold(false))
        act(() => vi.advanceTimersByTime(19000))
        expect(view.current.code).toBe('401')
        act(() => vi.advanceTimersByTime(1000))
        expect(view.current.code).toBe('403')
        vi.useRealTimers()
    })

    it('keeps a chosen starting view over the role’s own', async () => {
        localStorage.setItem('dispatch.drone', JSON.stringify({ open: 'all' }))
        signIn('Plant Manager', '405')
        expect(await open()).toMatchObject({ current: { code: null, playing: false } })
    })
})

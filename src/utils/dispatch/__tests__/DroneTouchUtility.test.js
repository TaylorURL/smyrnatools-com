import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DroneTouch } from '../drone/DroneTouchUtility'

describe('DroneTouch', () => {
    let canvas, on
    const touch = (name, ...points) => {
        const event = new Event(name, { cancelable: true })
        event.targetTouches = points.map(([clientX, clientY]) => ({ clientX, clientY }))
        canvas.dispatchEvent(event)
        return event.defaultPrevented
    }
    beforeEach(() => {
        canvas = document.createElement('canvas')
        on = { drag: vi.fn(), end: vi.fn(), pinch: vi.fn(), start: vi.fn() }
        new DroneTouch(canvas, on)
    })

    it('leaves one finger going up or down to the page', () => {
        touch('touchstart', [100, 100])
        expect(touch('touchmove', [103, 130])).toBe(false)
        expect(touch('touchmove', [180, 130])).toBe(false)
        expect(on.start).not.toHaveBeenCalled()
    })

    it('turns the scene with one finger going sideways', () => {
        touch('touchstart', [100, 100])
        expect(touch('touchmove', [120, 104])).toBe(true)
        expect(on.drag).toHaveBeenCalledWith(20, 4)
        touch('touchend')
        expect(on.end).toHaveBeenCalledTimes(1)
    })

    it('keeps the page still under two fingers, and zooms, twists and moves together', () => {
        touch('touchstart', [100, 100])
        expect(touch('touchstart', [100, 100], [200, 100])).toBe(true)
        expect(touch('touchmove', [150, 50], [150, 250])).toBe(true)
        const { at, from, scale, twist } = on.pinch.mock.calls[0][0]
        expect({ at, from, scale }).toEqual({ at: { x: 150, y: 150 }, from: { x: 150, y: 100 }, scale: 2 })
        expect(twist).toBeCloseTo(Math.PI / 2)
    })

    it('carries on with the finger left down, as one use', () => {
        touch('touchstart', [100, 100], [200, 100])
        touch('touchend', [100, 100])
        touch('touchmove', [100, 112])
        expect(on.drag).toHaveBeenCalledWith(0, 12)
        touch('touchend')
        expect(on.start).toHaveBeenCalledTimes(1)
        expect(on.end).toHaveBeenCalledTimes(1)
    })
})

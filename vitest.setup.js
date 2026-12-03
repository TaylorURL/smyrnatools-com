import '@testing-library/jest-dom'

import { vi } from 'vitest'

// The tests call `jest.*`; Vitest's `vi` has the same functions, so it stands in for `jest`.
global.jest = vi

// jsdom does not implement ResizeObserver, and components that measure
// themselves construct one on mount.
global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
}

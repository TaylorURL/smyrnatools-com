/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { needsDarkText } from '../../hooks/themes/useAccentColor'
import { useUserAccent } from '../../hooks/themes/useUserAccent'
import UserUtility from '../../utils/users/UserUtility'

/** Avatar sizes (width and font size) by name. A number for `size` overrides them. */
const SIZE_PRESETS = {
    lg: { diameter: 34, fontSize: 13 },
    md: { diameter: 28, fontSize: 12 },
    sm: { diameter: 24, fontSize: 12 },
    xl: { diameter: 56, fontSize: 20 }
}

/** A user's initials on their accent colour, used for every avatar. Give `accentColor` if you have
 *  it, or `userId` to look it up; `ring` adds a 2px outline for use on coloured backgrounds. */
function UserAvatar({
    accentColor,
    children,
    className = '',
    initials: initialsProp,
    name,
    ring = false,
    rounded = 'full',
    size = 'md',
    style: styleOverride,
    title,
    userId,
    ...rest
}) {
    const resolvedFromHook = useUserAccent(accentColor ? null : userId)
    const finalAccent = accentColor || resolvedFromHook || DEFAULT_ACCENT_COLOR
    const preset = typeof size === 'string' ? SIZE_PRESETS[size] || SIZE_PRESETS.md : null
    const diameter = preset ? preset.diameter : Number(size) || SIZE_PRESETS.md.diameter
    const fontSize = preset ? preset.fontSize : diameter < 40 ? 12 : 20
    const letters = (initialsProp ?? UserUtility.getInitials(name || '')) || ''
    const radiusClass = rounded === 'full' ? 'rounded-full' : 'rounded-[4px]'
    const textClass = needsDarkText(finalAccent)
        ? 'text-[color:var(--on-accent-dark)]'
        : 'text-[color:var(--on-accent-light)]'
    const ringClass = ring ? 'ring-2 ring-bg-primary' : ''
    return (
        <span
            className={`relative inline-flex shrink-0 select-none items-center justify-center font-semibold animate-fade-in-fast motion-reduce:animate-none ${textClass} ${radiusClass} ${ringClass} ${className}`}
            style={{
                background: finalAccent,
                fontSize: `${fontSize}px`,
                height: `${diameter}px`,
                minWidth: `${diameter}px`,
                width: `${diameter}px`,
                ...styleOverride
            }}
            title={title}
            {...rest}
        >
            {letters || <i className="fas fa-user" aria-hidden="true" />}
            {children}
        </span>
    )
}

export default UserAvatar

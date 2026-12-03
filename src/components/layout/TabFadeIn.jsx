import React from 'react'

/** Remounts its children when `animationKey` changes, so new content fades in (no fade under
 *  reduced motion). `className` adds layout classes without replacing the animation. */
export default function TabFadeIn({ animationKey, children, className }) {
    return (
        <div key={animationKey} className={`animate-fade-in-fast motion-reduce:animate-none ${className || ''}`}>
            {children}
        </div>
    )
}

import React from 'react'

export const ActionButton = ({ icon, label, onClick, variant = 'subtle' }) => (
    <button
        type="button"
        className={variant === 'primary' ? 'btn-primary' : 'btn-secondary'}
        onClick={onClick}
        aria-label={label}
    >
        {icon && <i className={`fas ${icon} text-[12px]`} />}
        {label && <span>{label}</span>}
    </button>
)

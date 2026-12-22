import React from 'react'

/** Dot colour per tone. The badge body is always neutral; colour lives only in the leading dot
 *  or icon, and `!important` body classes keep callers from changing that. In dark the accent is
 *  mixed with white, enough for a black accent to show; keep it in step with `getRoleColor`. */
const TONE_DOT_CLS = {
    accent: 'bg-accent [html.dark_&]:bg-[color-mix(in_srgb,var(--accent)_55%,white)]',
    danger: 'bg-status-danger',
    info: 'bg-status-shop',
    neutral: 'bg-status-spare',
    success: 'bg-status-active',
    warning: 'bg-status-warning'
}

/** Icon colour per tone, for `icon` (which replaces the dot) and `trailingIcon`. */
const TONE_ICON_CLS = {
    accent: 'text-accent [html.dark_&]:text-[color:color-mix(in_srgb,var(--accent)_55%,white)]',
    danger: 'text-status-danger',
    info: 'text-status-shop',
    neutral: 'text-status-spare',
    success: 'text-status-active',
    warning: 'text-status-warning'
}

/** Sizes per badge size. The height is fixed, so 12px text fits without its tails being cut off.
 *  A removable badge is 36px tall at every size, to hold its button. */
const SIZE_STYLES = {
    lg: { box: 'h-7 gap-2 px-3 text-[13px]', dot: 'h-2 w-2', icon: 'text-[12px]' },
    md: { box: 'h-6 gap-1 px-2 text-[12px]', dot: 'h-1.5 w-1.5', icon: 'text-[10px]' },
    sm: { box: 'h-5 gap-1 px-2 text-[12px]', dot: 'h-1.5 w-1.5', icon: 'text-[10px]' },
    xs: { box: 'h-4 gap-1 px-1 text-[12px]', dot: 'h-1.5 w-1.5', icon: 'text-[10px]' }
}

/** Label for a numeric `count`, capped at "99+". Null for zero, negatives and non-numbers,
 *  which leaves a badge with a dot and no label. */
const formatCount = (count) => {
    if (typeof count !== 'number' || count <= 0) return null
    if (count > 99) return '99+'
    return String(count)
}

/** Renders an icon slot. A string is a Font Awesome name, with or without `fa-`; a React node
 *  is rendered as it is. */
const renderIconNode = (node, sizeCfg, colorCls) => {
    if (!node) return null
    if (typeof node === 'string') {
        const name = node.replace(/^fa-/, '')
        return <i className={`fas fa-${name} ${sizeCfg.icon} ${colorCls}`} aria-hidden="true" />
    }
    return node
}

/** Removes the colour properties from a caller's inline `style` so the body stays neutral.
 *  Returns undefined when nothing else is left. */
const cleanStyleProp = (style) => {
    if (!style || typeof style !== 'object') return style
    const { background, backgroundColor, color, ...rest } = style
    void background
    void backgroundColor
    void color
    return Object.keys(rest).length > 0 ? rest : undefined
}

export default function Badge({
    children,
    tone = 'neutral',
    variant,
    size = 'sm',
    shape: _shape,
    weight: _weight,
    uppercase: _uppercase,
    icon,
    trailingIcon,
    dot: _dot,
    count,
    removable = false,
    onRemove,
    as,
    onClick,
    href,
    active = false,
    pulse = false,
    bg,
    fg,
    title,
    className = '',
    ...rest
}) {
    const sizeCfg = SIZE_STYLES[size] ?? SIZE_STYLES.sm
    const isCustom = variant === 'custom' || variant === 'custom-solid'

    const interactive = Boolean(onClick) || as === 'button' || Boolean(href)
    const Element = as || (href ? 'a' : interactive ? 'button' : 'span')

    // An inline background would beat every class below, so it is removed first.
    const cleanedRest = { ...rest, style: cleanStyleProp(rest.style) }
    if (cleanedRest.style === undefined) delete cleanedRest.style

    // The `!` marks on the second line are needed: Tailwind's output order, not class order,
    // decides which utility wins, so without them a caller's class could override these.
    const classes = [
        'inline-flex items-center justify-center text-center align-middle shrink-0 box-border whitespace-nowrap leading-none',
        '!normal-case !tracking-normal !font-medium !text-text-primary !bg-bg-tertiary !rounded-[3px]',
        sizeCfg.box,
        removable && '!h-9 !pr-0',
        interactive &&
            'cursor-pointer transition-colors duration-150 hover:!bg-border-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary',
        active && 'ring-1 ring-inset ring-accent/40',
        pulse && 'animate-pulse motion-reduce:animate-none',
        className
    ]
        .filter(Boolean)
        .join(' ')

    // One leading mark: the caller's `icon`, else a dot when there is a colour for it, else
    // nothing. `bg` and `fg` colour only that mark, never the body.
    const dotColorCls = isCustom ? '' : (TONE_DOT_CLS[tone] ?? TONE_DOT_CLS.neutral)
    const iconColorCls = isCustom ? '' : (TONE_ICON_CLS[tone] ?? TONE_ICON_CLS.neutral)
    const customColor = isCustom ? bg || fg : null
    const renderDot = !icon && (!isCustom || customColor)

    const leadingEl = icon ? (
        renderIconNode(icon, sizeCfg, isCustom ? '' : iconColorCls)
    ) : renderDot ? (
        <span
            className={`shrink-0 rounded-full ${sizeCfg.dot} ${dotColorCls}`}
            /* eslint-disable-next-line react/forbid-dom-props -- data-driven dot colour for variant="custom" */
            style={customColor ? { background: customColor } : undefined}
            aria-hidden="true"
        />
    ) : null

    // A custom colour needs a wrapper, because the icon may be a caller's node that takes no style.
    const leadingWrapper =
        icon && customColor ? (
            <span
                className="inline-flex shrink-0"
                /* eslint-disable-next-line react/forbid-dom-props -- data-driven icon colour for variant="custom" */
                style={{ color: customColor }}
            >
                {leadingEl}
            </span>
        ) : (
            leadingEl
        )

    const content = count != null ? formatCount(count) : children

    const removeBtn = removable ? (
        <button
            type="button"
            onClick={(e) => {
                e.stopPropagation()
                onRemove?.()
            }}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-[12px] text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary active:bg-border-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none"
            aria-label="Remove"
        >
            <i className="fas fa-times" aria-hidden="true" />
        </button>
    ) : null

    const elementProps = {
        className: classes,
        onClick,
        title,
        ...cleanedRest
    }
    if (Element === 'button') {
        elementProps.type = elementProps.type ?? 'button'
    }
    if (Element === 'a' && href) {
        elementProps.href = href
    }

    // `content` goes straight into the flex row, unwrapped, so each child gets the row's gap.
    return (
        <Element {...elementProps}>
            {leadingWrapper}
            {content != null && content !== '' && content}
            {renderIconNode(trailingIcon, sizeCfg, isCustom ? '' : iconColorCls)}
            {removeBtn}
        </Element>
    )
}

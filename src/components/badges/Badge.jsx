import React from 'react'

/** Dot colour per tone. The badge body is always neutral; colour lives only in the leading dot
 *  or icon, and `!important` body classes keep callers from changing that. */
const TONE_DOT_CLS = {
    accent: 'bg-accent',
    danger: 'bg-status-danger',
    info: 'bg-status-shop',
    neutral: 'bg-status-spare',
    success: 'bg-status-active',
    warning: 'bg-status-warning'
}

/** Icon colour per tone, for `icon` (which replaces the dot) and `trailingIcon`. */
const TONE_ICON_CLS = {
    accent: 'text-accent',
    danger: 'text-status-danger',
    info: 'text-status-shop',
    neutral: 'text-status-spare',
    success: 'text-status-active',
    warning: 'text-status-warning'
}

/** Sizes per badge size. Left padding is lighter because the dot already adds weight there. */
const SIZE_STYLES = {
    lg: {
        dotSize: 'h-2 w-2',
        gap: 'gap-2',
        iconSize: 'text-[11px]',
        pad: 'pl-2.5 pr-3 py-1',
        removeSize: 'h-4 w-4',
        text: 'text-[13px]'
    },
    md: {
        dotSize: 'h-1.5 w-1.5',
        gap: 'gap-1.5',
        iconSize: 'text-[10px]',
        pad: 'pl-2 pr-2.5 py-1',
        removeSize: 'h-3.5 w-3.5',
        text: 'text-[12px]'
    },
    sm: {
        dotSize: 'h-1.5 w-1.5',
        gap: 'gap-1.5',
        iconSize: 'text-[10px]',
        pad: 'pl-1.5 pr-2 py-[3px]',
        removeSize: 'h-3 w-3',
        text: 'text-[11.5px]'
    },
    xs: {
        dotSize: 'h-1.5 w-1.5',
        gap: 'gap-1',
        iconSize: 'text-[9px]',
        // 2px is the least vertical padding that keeps g, y, p and q from being cut off.
        pad: 'pl-1 pr-1.5 py-0.5',
        removeSize: 'h-3 w-3',
        text: 'text-[10.5px]'
    }
}

/** Every shape maps to `rounded` on purpose: all badges share one corner radius. */
const SHAPE_CLS = {
    pill: 'rounded',
    rounded: 'rounded',
    'rounded-md': 'rounded',
    square: 'rounded'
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
        return <i className={`fas fa-${name} ${sizeCfg.iconSize} ${colorCls}`} aria-hidden="true" />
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
    shape = 'rounded',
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
    const shapeCls = SHAPE_CLS[shape] ?? SHAPE_CLS.rounded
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
        sizeCfg.text,
        sizeCfg.pad,
        sizeCfg.gap,
        shapeCls,
        interactive && 'cursor-pointer transition-[transform,filter] duration-100 ease-out hover:brightness-95',
        active && 'ring-1 ring-inset ring-accent/40',
        pulse && 'animate-pulse',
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
            className={`shrink-0 rounded-full ${sizeCfg.dotSize} ${dotColorCls}`}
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
            className={`-mr-1 ml-0.5 inline-flex items-center justify-center hover:bg-current/10 ${sizeCfg.removeSize} ${sizeCfg.iconSize}`}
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

export { cleanStyleProp, SIZE_STYLES }

/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { UserService } from '../../services/users/UserService'
import { DIALOG_INPUT } from '../dialogs/Dialog'

const DROPDOWN_MAX_HEIGHT = 256
const DROPDOWN_VIEWPORT_GUTTER = 8

const formatUserLabel = (user) => {
    const name = `${user?.firstName || ''} ${user?.lastName || ''}`.trim()
    return name || user?.email || user?.id || 'Unknown user'
}

/** Boxes and search field share these columns: one in the dialog, several across a wide record. */
const COLUMNS = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-2'

/** Picks a plant's managers; the caller holds `managerIds`. The results list is portaled to
 *  `document.body` so the card or dialog around it can't clip it. */
export default function PlantManagersEditor({ managerIds, onChange, disabled = false }) {
    const [allUsers, setAllUsers] = useState([])
    const [usersLoading, setUsersLoading] = useState(true)
    const [pickerQuery, setPickerQuery] = useState('')
    const [pickerOpen, setPickerOpen] = useState(false)
    const [dropdownRect, setDropdownRect] = useState(null)
    const inputRef = useRef(null)

    useEffect(() => {
        let cancelled = false
        ;(async () => {
            setUsersLoading(true)
            try {
                const users = await UserService.getAllUsersWithProfilesAndRoles()
                if (!cancelled) setAllUsers(Array.isArray(users) ? users : [])
            } catch (error) {
                if (!cancelled) {
                    console.error('Failed to load users for plant manager picker:', error)
                    setAllUsers([])
                }
            } finally {
                if (!cancelled) setUsersLoading(false)
            }
        })()
        return () => {
            cancelled = true
        }
    }, [])

    const usersById = useMemo(() => {
        const map = new Map()
        allUsers.forEach((user) => {
            if (user?.id) map.set(user.id, user)
        })
        return map
    }, [allUsers])

    const attachedManagers = useMemo(
        () =>
            (managerIds || []).map((id) => ({
                id,
                user: usersById.get(id) || null
            })),
        [managerIds, usersById]
    )

    const pickerResults = useMemo(() => {
        const query = pickerQuery.trim().toLowerCase()
        const attachedSet = new Set(managerIds || [])
        return allUsers
            .filter((user) => user?.id && !attachedSet.has(user.id))
            .filter((user) => {
                if (!query) return true
                const haystack = `${user.firstName || ''} ${user.lastName || ''} ${user.email || ''}`.toLowerCase()
                return haystack.includes(query)
            })
            .sort((a, b) => {
                const aName = `${a.lastName || ''} ${a.firstName || ''}`.toLowerCase()
                const bName = `${b.lastName || ''} ${b.firstName || ''}`.toLowerCase()
                return aName.localeCompare(bName)
            })
            .slice(0, 30)
    }, [allUsers, pickerQuery, managerIds])

    /** Places the list above or below the input, whichever has more room, at the input's width. */
    const recomputeDropdownRect = useCallback(() => {
        const el = inputRef.current
        if (!el) {
            setDropdownRect(null)
            return
        }
        const rect = el.getBoundingClientRect()
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0
        const spaceBelow = viewportHeight - rect.bottom - DROPDOWN_VIEWPORT_GUTTER
        const spaceAbove = rect.top - DROPDOWN_VIEWPORT_GUTTER
        const flipAbove = spaceBelow < Math.min(DROPDOWN_MAX_HEIGHT, 160) && spaceAbove > spaceBelow
        const availableHeight = Math.max(120, Math.min(DROPDOWN_MAX_HEIGHT, flipAbove ? spaceAbove : spaceBelow))
        setDropdownRect({
            flipAbove,
            height: availableHeight,
            left: rect.left,
            top: flipAbove ? rect.top - 4 : rect.bottom + 4,
            width: rect.width
        })
    }, [])

    useLayoutEffect(() => {
        if (!pickerOpen) return undefined
        recomputeDropdownRect()
        const handle = () => recomputeDropdownRect()
        window.addEventListener('resize', handle)
        window.addEventListener('scroll', handle, { capture: true, passive: true })
        return () => {
            window.removeEventListener('resize', handle)
            window.removeEventListener('scroll', handle, { capture: true })
        }
    }, [pickerOpen, recomputeDropdownRect])

    const attachManager = (userId) => {
        if (!userId || (managerIds || []).includes(userId)) return
        onChange([...(managerIds || []), userId])
        setPickerQuery('')
        setPickerOpen(false)
    }

    const removeManager = (userId) => {
        onChange((managerIds || []).filter((id) => id !== userId))
    }

    const dropdownStyle = dropdownRect
        ? dropdownRect.flipAbove
            ? {
                  left: dropdownRect.left,
                  maxHeight: dropdownRect.height,
                  top: dropdownRect.top,
                  transform: 'translateY(-100%)',
                  width: dropdownRect.width
              }
            : {
                  left: dropdownRect.left,
                  maxHeight: dropdownRect.height,
                  top: dropdownRect.top,
                  width: dropdownRect.width
              }
        : null

    const renderDropdown = () => {
        if (!pickerOpen || usersLoading || !dropdownStyle || typeof document === 'undefined') return null
        return createPortal(
            <div
                role="listbox"
                aria-label="Manager candidates"
                className="fixed z-modal-menu overflow-y-auto rounded-card border border-border-light bg-bg-primary p-1 shadow-modal"
                style={dropdownStyle}
            >
                {pickerResults.length === 0 ? (
                    <div className="px-3 py-2 text-[13px] text-text-secondary">No matching users</div>
                ) : (
                    pickerResults.map((user) => (
                        <button
                            type="button"
                            key={user.id}
                            role="option"
                            aria-selected={false}
                            onMouseDown={(event) => {
                                event.preventDefault()
                                attachManager(user.id)
                            }}
                            className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent px-3 text-left text-[13px] transition-colors duration-150 ease-out motion-reduce:transition-none hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                        >
                            <span className="min-w-0 truncate text-text-primary">{formatUserLabel(user)}</span>
                            {user.email && (
                                <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                                    {user.email}
                                    {user.roleName ? ` · ${user.roleName}` : ''}
                                </span>
                            )}
                        </button>
                    ))
                )}
            </div>,
            document.body
        )
    }

    return (
        <div className="flex flex-col gap-3">
            {attachedManagers.length === 0 ? (
                <p className="m-0 text-[13px] text-text-secondary">No managers attached yet.</p>
            ) : (
                <ul className={`m-0 list-none p-0 ${COLUMNS}`}>
                    {attachedManagers.map(({ id, user }) => (
                        <li
                            key={id}
                            className="flex items-center justify-between gap-2 rounded-card border border-border-light bg-bg-primary px-3 py-2"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="truncate text-[13px] font-medium text-text-primary">
                                    {user ? formatUserLabel(user) : id}
                                </div>
                                {user?.email && (
                                    <div className="truncate text-[12px] text-text-secondary max-md:whitespace-normal max-md:[overflow-wrap:anywhere]">
                                        {user.email}
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => removeManager(id)}
                                disabled={disabled}
                                className="btn-secondary"
                                title="Remove manager"
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <div className={COLUMNS}>
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={pickerOpen && !usersLoading}
                    aria-haspopup="listbox"
                    aria-label="Search by name or email to attach a manager"
                    value={pickerQuery}
                    onChange={(event) => {
                        setPickerQuery(event.target.value)
                        setPickerOpen(true)
                    }}
                    onFocus={() => setPickerOpen(true)}
                    onBlur={() => setTimeout(() => setPickerOpen(false), 150)}
                    placeholder={usersLoading ? 'Loading users…' : 'Search by name or email to attach a manager…'}
                    disabled={usersLoading || disabled}
                    className={`${DIALOG_INPUT} text-ellipsis`}
                />
                {renderDropdown()}
            </div>
        </div>
    )
}

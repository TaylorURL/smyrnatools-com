/** `current` with only what was added to or removed from `loaded` on the page, so a save keeps what someone else changed
 *  meanwhile. */
export const mergeListEdits = (current, loaded, edited) => [
    ...current.filter((item) => edited.includes(item) || !loaded.includes(item)),
    ...edited.filter((item) => !loaded.includes(item) && !current.includes(item))
]

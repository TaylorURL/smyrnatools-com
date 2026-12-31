/** The saved list with the additions and removals made on this page, so another person's stay in it. */
export const mergeListEdits = (current, loaded, edited) => [
    ...current.filter((item) => edited.includes(item) || !loaded.includes(item)),
    ...edited.filter((item) => !loaded.includes(item) && !current.includes(item))
]

import React from 'react'

import YardBoardUtility from '../../utils/yards/YardBoardUtility'
import YardTag from './YardTag'

/** One plant on the board: its code, name and counts, then its trucks. `onOpenPlant` makes the
 *  heading a button that narrows the page to this plant. */
export default function YardPlantTile({ fleet, isPartial, large, mark, onOpenPlant, onSelect, plant, selectedId }) {
    const drivers = isPartial ? '' : YardBoardUtility.describeDrivers(plant.spareDrivers)
    const name = plant.name || (plant.code ? '' : 'No Plant')
    const heading = (
        <>
            <span className="font-mono text-[13px] font-semibold text-text-primary">{plant.code || '—'}</span>{' '}
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-text-primary">
                {name}
            </span>
        </>
    )
    return (
        <section
            aria-label={`Plant ${plant.code} ${name}`}
            className="flex min-w-0 flex-col gap-2 border-b border-r border-solid border-border-light bg-bg-primary p-2 max-md:p-3"
        >
            <header className="flex flex-col">
                <h3 className="m-0 flex min-w-0">
                    {onOpenPlant ? (
                        <button
                            type="button"
                            onClick={() => onOpenPlant(plant.code)}
                            aria-label={`${[plant.code || '—', name].filter(Boolean).join(' ')}, show only this plant`}
                            className="flex min-w-0 flex-1 cursor-pointer items-baseline gap-2 rounded-[3px] border-none bg-transparent p-0 text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent max-md:min-h-9 max-md:items-center"
                        >
                            {heading}
                        </button>
                    ) : (
                        <span className="flex min-w-0 flex-1 items-baseline gap-2">{heading}</span>
                    )}
                </h3>
                <p
                    className={`m-0 flex flex-wrap text-xs tabular-nums text-text-secondary ${large ? 'gap-x-6' : 'justify-between gap-x-2'}`}
                >
                    <span>
                        {isPartial ? `${plant.shown} Shown` : `${plant.running} of ${plant.total} ${fleet.running}`}
                    </span>
                    {drivers && (
                        <span className={plant.spareDrivers < 0 ? 'font-medium text-status-warning' : ''}>
                            {drivers}
                        </span>
                    )}
                </p>
            </header>
            {plant.groups.map((group) => (
                <div
                    key={group.status}
                    role="group"
                    aria-label={`${group.word || fleet.running}, ${group.tags.length}`}
                    className={
                        large
                            ? 'grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2'
                            : 'flex flex-wrap items-center gap-1 max-lg:gap-2'
                    }
                >
                    {group.word && (large || group.status !== 'In Shop') && (
                        <span
                            className={`text-xs tabular-nums text-text-secondary ${large ? 'col-span-full mt-2 font-medium' : ''}`}
                        >
                            {group.word}
                            {large && ` ${group.tags.length}`}
                        </span>
                    )}
                    {group.tags.map((tag) => (
                        <YardTag
                            key={tag.id}
                            large={large}
                            lit={mark ? mark.test(tag) : null}
                            onSelect={onSelect}
                            selected={tag.id === selectedId}
                            tag={tag}
                        />
                    ))}
                </div>
            ))}
        </section>
    )
}

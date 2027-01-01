import React from 'react'

import { BoardNumber, BoardSwitch, SettingsHeading } from './DispatchSettingsMenu'

const SELECT_CLS =
    'h-9 w-36 cursor-pointer rounded-[4px] border border-border-medium bg-bg-primary pl-2 pr-8 text-[13px] text-text-primary focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent'

function Choice({ label, value, options, onChange }) {
    return (
        <label className="flex items-center gap-3 px-3 py-1">
            <span className="flex-1 text-[13px] font-medium text-text-primary">{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)} className={SELECT_CLS}>
                {options.map(([option, text]) => (
                    <option key={option} value={option}>
                        {text}
                    </option>
                ))}
            </select>
        </label>
    )
}

/** What the Drone View opens on, how it turns and moves, and which plants it stops at, kept on this device. */
export default function DispatchDroneSettings({ plants, view }) {
    const { change, home, saved } = view
    const skips = new Set(saved.skip)
    return (
        <>
            <SettingsHeading>Drone View</SettingsHeading>
            <Choice
                label="Opens On"
                value={saved.open}
                onChange={(open) => change({ open })}
                options={[
                    ['auto', 'Automatic'],
                    ...(home ? [['mine', 'My Plant']] : []),
                    ['rotation', 'Rotation'],
                    ['all', 'All Plants'],
                    ...plants.map(({ plant_code: code, plant_name: name }) => [code, `${code} ${name}`])
                ]}
            />
            <Choice
                label="Camera"
                value={saved.camera}
                onChange={(camera) => change({ camera })}
                options={[
                    ['sweep', 'Slow Pan'],
                    ['circle', 'Full Circle'],
                    ['still', 'Still']
                ]}
            />
            <BoardNumber
                label="Time at Each Plant"
                unit="seconds"
                value={saved.seconds}
                min={5}
                max={600}
                onChange={async (seconds) => {
                    change({ seconds })
                    return true
                }}
            />
            <BoardSwitch label="Ground Labels" checked={saved.words} onChange={(words) => change({ words })} />
            <SettingsHeading>Plants in the Rotation</SettingsHeading>
            {plants.map(({ plant_code: code, plant_name: name }) => (
                <BoardSwitch
                    key={code}
                    label={`${code} ${name}`}
                    checked={!skips.has(code)}
                    onChange={(on) =>
                        change({ skip: on ? saved.skip.filter((other) => other !== code) : [...saved.skip, code] })
                    }
                />
            ))}
        </>
    )
}

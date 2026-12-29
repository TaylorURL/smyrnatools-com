import { expect, it } from 'vitest'

import { yardScoreRows, yardScoreSummary } from '../DispatchScoreUtility'

const plants = ['401', '402', '403', '404'].map((code) => ({ plant_code: code, plant_name: `Plant ${code}` }))
const scores = new Map([
    ['401', { idle: 1, over_minutes: '9.5', visits: 10 }],
    ['402', { idle: 5, over_minutes: '40', visits: 10 }],
    ['404', { idle: 10, over_minutes: '4', visits: 100 }]
])

it('ranks plants by score, then by the least time over, and leaves out a plant with no stays', () => {
    expect(yardScoreRows(plants, scores).map(({ code, rank, score }) => [code, rank, score])).toEqual([
        ['401', 2, 90],
        ['402', 3, 50],
        ['403', null, null],
        ['404', 1, 90]
    ])
})

it('scores the whole fleet from its stays, not from the plant scores', () => {
    expect(yardScoreSummary(yardScoreRows(plants, scores))).toEqual({
        over: 16,
        overMinutes: 53.5,
        plants: 3,
        score: 87,
        visits: 120
    })
})

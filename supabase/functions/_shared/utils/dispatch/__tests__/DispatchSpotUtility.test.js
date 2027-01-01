import { nextSpots } from '../DispatchSpotUtility.ts'

// Plant 401's loading spot, and how many degrees one metre is there
const LAT = 29.86762
const LNG = -95.51952
const NORTH = 1 / 111320
const EAST = NORTH / Math.cos((LAT * Math.PI) / 180)
const at = (east, north, id = 't1') => ({ id, latitude: LAT + north * NORTH, longitude: LNG + east * EAST })
const heading = (...moves) => moves.reduce((held, move) => nextSpots([at(...move)], held) ?? held, null).t1[2]

test('a truck faces the way it drove, and GPS drift does not turn it', () => {
    expect(heading([0, 0])).toBe(null)
    expect(heading([0, 0], [20, 0])).toBe(90)
    expect(heading([0, 0], [20, 0], [18, 1])).toBe(90)
})

test('a truck that backs up keeps its nose where it was', () => {
    expect(heading([0, 0], [0, 20], [0, 8])).toBe(0)
    // Too far to have backed in one reading, so it turned round
    expect(heading([0, 0], [0, 40], [0, -10])).toBe(180)
})

test('nothing is saved until a truck moves, comes or goes', () => {
    const held = nextSpots([at(0, 0)], null)
    expect(nextSpots([at(1, 1)], held)).toBe(null)
    expect(nextSpots([at(5000, 0)], held)).toEqual({})
    expect(Object.keys(nextSpots([at(0, 0), at(30, 0, 't2')], held))).toEqual(['t1', 't2'])
})

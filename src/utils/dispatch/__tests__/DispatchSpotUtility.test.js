import { spotInYard, trucksByPlant } from '../DispatchSpotUtility'

const row = (code, more = {}) => ({ code, rotation: { trucks: [] }, yard: { clocks: [], parked: [] }, ...more })
const truck = (id) => ({ samsara_id: id, truck_name: id })
const AT_401 = [29.86762, -95.51952, 90]

test('a spot on the loading spot is the middle of the yard, facing east', () => {
    expect(spotInYard('401', AT_401)).toEqual({ a: 0, x: 0, y: 0 })
    expect(spotInYard('402', AT_401)).toBe(null)
})

test('each truck is drawn once: where Dispatch counts it, or on the ground it stands on', () => {
    const rows = [
        row('401', { yard: { clocks: [], parked: [truck('off')] } }),
        row('402', { rotation: { trucks: [{ stage: 'toJob', truck: truck('out') }] } })
    ]
    const spots = { off: AT_401, out: AT_401, shop: AT_401 }
    const [first, second] = trucksByPlant(rows, ['off', 'out', 'shop', 'away'].map(truck), spots)
    expect(first.map((item) => [item.truck.samsara_id, item.stage, !!item.spot])).toEqual([
        ['off', 'parked', true],
        ['shop', 'parked', true]
    ])
    expect(second.map((item) => [item.truck.samsara_id, item.spot])).toEqual([['out', null]])
})

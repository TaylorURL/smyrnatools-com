/** Each rotation stage's fill and, where its name is written in colour, the ink that reads on a chip.
 *  Red is left out: it marks only a truck past its time. `yard` and `road` are trucks
 *  whose stage in the yard, or way on the road, is not known. */
export const STAGE_FILL_CLS = {
    empty: 'border border-stage-road',
    idle: 'bg-stage-idle',
    loading: 'bg-stage-loading',
    road: 'bg-stage-road/50',
    site: 'bg-stage-site',
    slumping: 'bg-stage-slumping',
    ticketed: 'bg-stage-ticketed',
    toJob: 'bg-stage-road',
    toPlant: 'bg-stage-return',
    yard: 'bg-border-medium'
}

export const STAGE_INK_CLS = {
    idle: 'text-stage-idle-ink',
    loading: 'text-stage-loading-ink',
    slumping: 'text-stage-slumping-ink',
    ticketed: 'text-stage-ticketed-ink',
    yard: 'text-text-secondary'
}

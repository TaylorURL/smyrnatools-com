/** Each rotation stage's fill and, where its name is written in colour, the ink that reads on a chip.
 *  Red is left out: it marks only a truck past its time. `yard` is a truck whose stage is not known. */
export const STAGE_FILL_CLS = {
    idle: 'bg-stage-idle',
    loading: 'bg-stage-loading',
    site: 'bg-stage-site',
    slumping: 'bg-stage-slumping',
    ticketed: 'bg-stage-ticketed',
    toJob: 'bg-stage-road',
    toPlant: 'bg-stage-return',
    transit: 'border border-stage-road',
    yard: 'bg-border-medium'
}

export const STAGE_INK_CLS = {
    idle: 'text-stage-idle-ink',
    loading: 'text-stage-loading-ink',
    slumping: 'text-stage-slumping-ink',
    ticketed: 'text-stage-ticketed-ink',
    yard: 'text-text-secondary'
}

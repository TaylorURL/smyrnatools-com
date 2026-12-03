import { Mixer } from '../../models/mixers/Mixer'
import { formatCentralDateTime } from '../plans/PlanUtility'

/** The rows for the mixer page's verification card, with their colours. */
export function buildMixerVerificationItems(mixer, updatedByEmail) {
    const instance = Mixer.ensureInstance(mixer)
    const isVerified = instance.isVerified()
    const hasUpdatedLast = Boolean(mixer.updatedLast)
    const changesAfterVerification = hasUpdatedLast && new Date(mixer.updatedAt) > new Date(mixer.updatedLast)

    // Green: verified this week. Amber: due again this week. Red: edited since, or never verified.
    const verifiedColor = hasUpdatedLast
        ? isVerified
            ? 'var(--success)'
            : changesAfterVerification
              ? 'var(--danger)'
              : 'var(--warning)'
        : 'var(--danger)'

    const verifiedValueColor = hasUpdatedLast
        ? isVerified
            ? 'inherit'
            : changesAfterVerification
              ? 'var(--danger)'
              : 'var(--warning)'
        : 'var(--danger)'

    const verifiedSuffix =
        hasUpdatedLast && !isVerified
            ? changesAfterVerification
                ? ' (Changes have been made)'
                : ' (It is a new week)'
            : ''

    return [
        {
            icon: 'fas fa-calendar-check',
            iconStyle: { color: verifiedColor },
            label: 'Verified',
            value: hasUpdatedLast ? `${formatCentralDateTime(mixer.updatedLast)}${verifiedSuffix}` : 'Never verified',
            valueStyle: { color: verifiedValueColor }
        },
        {
            icon: 'fas fa-user-check',
            iconStyle: { color: mixer.updatedBy ? 'var(--success)' : 'var(--danger)' },
            label: 'Verified By',
            title: `Last Updated: ${formatCentralDateTime(mixer.updatedAt)}`,
            value: mixer.updatedBy ? updatedByEmail || 'Unknown User' : 'No verification record',
            valueStyle: { color: mixer.updatedBy ? 'inherit' : 'var(--danger)' }
        }
    ]
}

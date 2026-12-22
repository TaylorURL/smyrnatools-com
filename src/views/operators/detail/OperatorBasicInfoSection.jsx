import Toggle from '../../../components/layout/Toggle'
import StarRating from '../../../components/ratings/StarRating'
import DetailViewSection from '../../../components/sections/DetailViewSection'
import { RATING_LABELS } from '../../../constants/operators/OperatorDetailConstants'
import GrammarUtility from '../../../utils/text/GrammarUtility'

/**
 * Basic information section: employee id / name / phone fields and the
 * rating star control + automatic-only CDL restriction toggle.
 */
function OperatorBasicInfoSection({
    automaticRestriction,
    canEditOperator,
    name,
    phone,
    rating,
    setAutomaticRestriction,
    setName,
    setPhone,
    setRating,
    setSmyrnaId,
    smyrnaId
}) {
    return (
        <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-user">
            <DetailViewSection.Card title="Personal Details" icon="fas fa-id-card">
                <div className="form-group">
                    <label htmlFor="operator-employee-id">Employee ID</label>
                    <input
                        id="operator-employee-id"
                        type="text"
                        value={smyrnaId}
                        onChange={(e) => setSmyrnaId(e.target.value)}
                        className="form-control"
                        disabled={!canEditOperator}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="operator-name">Name</label>
                    <input
                        id="operator-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="form-control"
                        disabled={!canEditOperator}
                    />
                </div>
                <div className="form-group">
                    <label htmlFor="operator-phone">Phone</label>
                    <input
                        id="operator-phone"
                        type="tel"
                        value={GrammarUtility.formatPhone(phone)}
                        onChange={(e) => setPhone(e.target.value)}
                        className="form-control"
                        placeholder="(555) 555-5555"
                        disabled={!canEditOperator}
                    />
                </div>
            </DetailViewSection.Card>
            <DetailViewSection.Card title="Rating" icon="fas fa-star">
                <div className="form-group">
                    <label>Rating</label>
                    <div className="flex min-h-[36px] items-center gap-3">
                        <StarRating
                            value={rating}
                            onChange={canEditOperator ? setRating : undefined}
                            size="lg"
                            tone="warning"
                        />
                        {rating > 0 && (
                            <span className="text-[13px] font-medium text-text-secondary">{RATING_LABELS[rating]}</span>
                        )}
                    </div>
                </div>
                <div className="form-group">
                    <label className={canEditOperator ? 'cursor-pointer' : 'cursor-not-allowed'}>
                        Automatic Only (CDL)
                        <span className="mt-2 flex min-h-[36px] items-center">
                            <Toggle
                                aria-describedby="operator-automatic-help"
                                checked={automaticRestriction}
                                disabled={!canEditOperator}
                                label="Automatic Only (CDL)"
                                onChange={setAutomaticRestriction}
                            />
                        </span>
                    </label>
                    <p id="operator-automatic-help" className="m-0 text-[13px] text-text-secondary">
                        Enable this if the operator has a CDL restriction that only allows them to drive automatic
                        transmission trucks
                    </p>
                </div>
            </DetailViewSection.Card>
        </DetailViewSection.Section>
    )
}

export default OperatorBasicInfoSection

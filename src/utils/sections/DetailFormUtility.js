import { DETAIL_FIELD_BUTTON_CLS, DETAIL_FIELD_BUTTON_DISABLED_CLS } from '../../constants/sections/DetailFormConstants'

/** Builds a picker field button's classes, greyed out when it is disabled. */
export function detailFieldButtonCls(disabled) {
    return disabled ? `${DETAIL_FIELD_BUTTON_CLS} ${DETAIL_FIELD_BUTTON_DISABLED_CLS}` : DETAIL_FIELD_BUTTON_CLS
}

export { notEmpty, assertUnreachable, containsWhiteSpace } from './src/other/validation';
export {
    isToday,
    isAfterToday,
    isBeforeToday as isDateBeforeToday,
    isSameOrAfterToday,
    isSameOrBeforeToday,
    isDateASameOrBeforeDateB,
    isDateAAfterDateB,
    isDateRangesOverlapping,
    isValidDate as isValidDateString,
} from './src/other/dateValidation';
export { erGyldigNorskOrgnummer } from './src/other/orgnrValidation';
export {
    textRegex,
    textGyldigRegex,
    isRequired,
    isNotEqualValue,
    hasMinLength,
    hasMaxLength,
    hasLegalChars,
    isEmpty,
    getIllegalChars,
    hasValue,
} from './src/form/generalFormValidation';
export {
    isValidNumberForm,
    isValidDecimal,
    isValidInteger,
    hasMaxValue,
    hasMinValue,
    formatValue,
} from './src/form/numberFormValidation';
export { isValidNumber } from './src/other/numberValidation';
export {
    erI22SvangerskapsukeEllerSenere,
    erUnder15ÅrPåDato,
    isAfterOrSameAsSixMonthsAgo,
    isBeforeTodayOrToday,
    isDatesNotTheSame,
    isLessThanThreeWeeksAgo,
    isMaxOneYearIntoTheFuture,
    isValidDate,
    isDateWithinRange,
    isBeforeOrSame,
    isBeforeDate,
    isAfterOrSame,
    isAfterDate,
    isPeriodNotOverlappingOthers,
    isLessThanOneAndHalfYearsAgo,
    isLessThanThreeWeeksBeforeFødsel,
    isBeforeToday,
    terminbekreftelsedatoMåVæreUtstedetEtter22Svangerskapsuke as terminbekreftelsedatoIsValid,
    isWeekday,
} from './src/form/dateFormValidation';

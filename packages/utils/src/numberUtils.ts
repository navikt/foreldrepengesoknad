export const trimNumberValue = (value: string): string => {
    return value.replace(/,/g, '.').replace(/\s/g, '').replace(/%/g, '');
};

const numberRegExp = RegExp(/^[-]?[0-9,.\s]*$/);

export const getFloatFromString = (value: string | undefined): number | undefined => {
    if (value !== undefined && value !== null && value.length > 0 && numberRegExp.test(value)) {
        const trimmedValue = trimNumberValue(value);
        const numberOfPoints = (trimmedValue.match(/\./g) || []).length;
        if (numberOfPoints > 1) {
            return undefined;
        }
        const numValue = Number.parseFloat(trimmedValue);
        return Number.isFinite(numValue) ? numValue : undefined;
    }
    return undefined;
};

export const getNumberFromNumberInputValue = (inputValue: string | undefined): number | undefined => {
    if (inputValue === undefined || inputValue === '' || Array.isArray(inputValue)) {
        return undefined;
    }
    const value = `${inputValue}`.replace(/,/g, '.').trim();
    if (value === '') {
        return undefined;
    }
    const numValue = Number(value);
    if (!Number.isFinite(numValue)) {
        return undefined;
    }
    return numValue;
};

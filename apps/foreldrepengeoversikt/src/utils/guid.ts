const s4 = () => {
    return String(Math.floor((1 + Math.random()) * 0x1_00_00)).slice(1);
};

export const guid = () => `${s4()}${s4()}-${s4()}-${s4()}-${s4()}-${s4()}${s4()}${s4()}`;

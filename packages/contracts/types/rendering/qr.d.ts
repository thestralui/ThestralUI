export type QRLevel = 'L' | 'M' | 'Q' | 'H';
export type QREncoder = (value: string, level: QRLevel) => {
    size: number;
    data: readonly (readonly boolean[])[];
};
//# sourceMappingURL=qr.d.ts.map
type Target = NonNullable<React.ComponentRef<'div'>['ownerDocument']['activeElement']>;
export declare function fieldValue(event: {
    currentTarget: React.SyntheticEvent['target'];
}): string;
export declare function moveSegment(target: Target): void;
export declare function pageLanguage(): string | undefined;
export declare function calendarFocus(target: Target): (key: string) => void | undefined;
export {};
//# sourceMappingURL=inputControlsHost.d.ts.map
import type { FormValues } from '../form/index.js';
import type { FieldValidationMode, FieldValidator, FieldValidityState } from './field.types.js';
export declare function createDefaultValidityState(valid?: boolean | null): FieldValidityState;
export declare function normalizeNativeValidity(state: FieldValidityState, showValueMissing: boolean): FieldValidityState;
export declare function isFilled(value: unknown): boolean;
export declare function shouldValidateOnChange(mode: FieldValidationMode, submitAttempted: boolean): boolean;
export declare function getValidationResult(validator: FieldValidator, value: unknown, formValues: FormValues): string[] | Promise<string[]>;
export declare function createValidationCommitter<Value>(commit: (value: Value) => void): {
    invalidate(): void;
    run(value: Value | PromiseLike<Value>): Value | Promise<Value>;
};
//# sourceMappingURL=validation.d.ts.map
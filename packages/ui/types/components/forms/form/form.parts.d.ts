import type { ThestralUIElement } from '../../../styling/types/types.js';
import type { ThestralUIEventDetails } from '../../../styling/eventDetails.js';
import type { ViewProps } from '../../../styling/types/native-view.js';
import * as React from 'react';
export type FormValidationMode = 'onSubmit' | 'onBlur' | 'onChange';
export type FormErrors = Record<string, string | string[]>;
export type FormValues = Record<string, any>;
export type FormFieldRegistration = {
    name?: string;
    controlId?: string;
    controlRef: React.MutableRefObject<any>;
    getValue: () => unknown;
    validate: () => void;
    validityData: {
        state: {
            valid: boolean | null;
        };
    };
};
type FormRegistryContextValue = {
    validationMode: FormValidationMode;
    errors: FormErrors;
    formElementRef: React.MutableRefObject<HTMLFormElement | null>;
    submitAttemptedRef: React.MutableRefObject<boolean>;
    clearErrors: (name?: string) => void;
    getValues: () => FormValues;
    registerField: (id: string, registration: FormFieldRegistration) => () => void;
};
export declare const FormRegistryContext: React.Context<FormRegistryContextValue>;
export declare const useFormRegistryContext: () => FormRegistryContextValue;
type FormTriggerContextValue = {
    onSubmit?: (event?: unknown) => unknown;
};
export declare const FormContext: import("../../../styling/types/types.js").StyledContext<FormTriggerContextValue, "onSubmit">;
export declare const useFormContext: (scope?: string) => FormTriggerContextValue, FormProvider: React.Provider<FormTriggerContextValue> & React.ProviderExoticComponent<Partial<FormTriggerContextValue> & {
    children?: React.ReactNode;
    scope?: string;
}>;
export declare const FormFrame: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, import("../../../styling/types/types.js").StackStyleBase, {}, import("../../../styling/types/types.js").StaticConfigPublic>;
export interface FormTriggerProps extends ViewProps {
    scope?: string;
}
export declare const FormTrigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof FormTriggerProps> & FormTriggerProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof FormTriggerProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
export type FormSubmitEventDetails = ThestralUIEventDetails<'submit' | 'trigger-press', unknown>;
export interface FormActions {
    validate: (fieldName?: string) => void;
}
type FormExtraProps<FormValue extends FormValues = FormValues> = {
    scope?: string;
    validationMode?: FormValidationMode;
    errors?: FormErrors;
    actionsRef?: React.RefObject<FormActions | null>;
    onSubmit?: (values: FormValue, details: FormSubmitEventDetails) => void | Promise<void>;
};
export type FormProps<FormValue extends FormValues = FormValues> = Omit<ViewProps, 'onSubmit'> & FormExtraProps<FormValue>;
type FormComponentType = <FormValue extends FormValues = FormValues>(props: FormProps<FormValue> & {
    ref?: React.Ref<any>;
}) => React.ReactElement;
export declare const Form: import("../../../styling/withStaticProperties.js").Combined<FormComponentType, {
    Trigger: import("../../../styling/types/types.js").ThestralUIComponent<import("../../../styling/types/types.js").TamaDefer, ThestralUIElement, Omit<import("../../../styling/types/native-view.js").RNThestralUIViewNonStyleProps, keyof FormTriggerProps> & FormTriggerProps, import("../../../styling/types/types.js").StackStyleBase, Omit<{}, keyof FormTriggerProps>, import("../../../styling/types/types.js").StaticConfigPublic>;
}>;
export declare namespace Form {
    type Actions = FormActions;
    type Errors = FormErrors;
    type Props<FormValue extends FormValues = FormValues> = FormProps<FormValue>;
    type SubmitEventDetails = FormSubmitEventDetails;
    type ValidationMode = FormValidationMode;
    type Values<FormValue extends FormValues = FormValues> = FormValue;
}
export {};
//# sourceMappingURL=form.parts.d.ts.map
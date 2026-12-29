/**
 * Copyright (c) Nicolas Gallagher.
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @flow
 */
import * as React from 'react';
import type { PlatformMethods } from '../types.js';
declare const TextInput: React.ForwardRefExoticComponent<{
    showSoftInputOnFocus?: boolean;
    caretHidden?: boolean;
    autoCapitalize?: 'characters' | 'none' | 'sentences' | 'words';
    autoComplete?: string | null;
    autoCompleteType?: string | null;
    autoCorrect?: boolean | null;
    autoFocus?: boolean | null;
    blurOnSubmit?: boolean | null;
    clearTextOnFocus?: boolean | null;
    defaultValue?: string | null;
    rows?: number | null;
    readOnly?: boolean | null;
    dir?: 'auto' | 'ltr' | 'rtl' | null;
    disabled?: boolean | null;
    editable?: boolean | null;
    enterKeyHint?: 'done' | 'enter' | 'next' | 'search' | 'send';
    inputMode?: 'none' | 'text' | 'decimal' | 'numeric' | 'tel' | 'search' | 'email' | 'url';
    inputAccessoryViewID?: string | null;
    keyboardType?: 'default' | 'email-address' | 'number-pad' | 'decimal-pad' | 'numbers-and-punctuation' | 'numeric' | 'phone-pad' | 'search' | 'url' | 'web-search';
    maxLength?: number | null;
    multiline?: boolean | null;
    numberOfLines?: number | null;
    onChange?: (e: any) => void;
    onChangeText?: (e: string) => void;
    onContentSizeChange?: (e: any) => void;
    onEndEditing?: (e: any) => void;
    onKeyPress?: (e: any) => void;
    onSelectionChange?: (e: any) => void;
    onScroll?: (e: any) => void;
    onSubmitEditing?: (e: any) => void;
    placeholder?: string | null;
    placeholderTextColor?: import("../types.js").ColorValue | null;
    returnKeyType?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
    secureTextEntry?: boolean | null;
    selectTextOnFocus?: boolean | null;
    selection?: {
        start: number;
        end?: number;
    };
    selectionColor?: import("../types.js").ColorValue | null;
    spellCheck?: boolean | null;
    style?: import("../types.js").GenericStyleProp<import("./types.js").TextInputStyle> | undefined;
    value?: string | null;
} & Omit<import("../View/index.js").ViewProps, "dir" | "style"> & React.RefAttributes<HTMLElement & PlatformMethods>> & {
    displayName: string;
    State: {
        _currentlyFocusedNode: object | null;
        currentlyFocusedField(): object | null;
        focusTextInput(textFieldNode: object | null): void;
        blurTextInput(textFieldNode: object | null): void;
    };
};
export { TextInput };
export default TextInput;
//# sourceMappingURL=index.d.ts.map
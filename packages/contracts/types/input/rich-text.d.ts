import type { ComponentType, ReactNode, RefObject } from 'react';
export type RichTag = 'p' | 'br' | 'b' | 'i' | 'u' | 's' | 'code' | 'a' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'ol' | 'ul' | 'li' | 'blockquote';
export type RichNode = string | {
    tag: RichTag;
    href?: string;
    children: RichNode[];
};
export type RichDocument = {
    html: string;
    nodes: RichNode[];
};
export type RichParser = (html: string) => RichDocument;
export type Format = 'bold' | 'italic' | 'underline' | 'strike' | 'code' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'unorderedList' | 'orderedList' | 'blockquote';
export type RichCommand = Format | 'link' | 'undo' | 'redo';
export type RichState = Partial<Record<Format | 'link', {
    isActive: boolean;
    isBlocking: boolean;
}>>;
export type TextSelection = {
    start: number;
    end: number;
    text: string;
};
export type RichHandle = {
    focus(): void;
    blur(): void;
    toggle(format: Format): void;
    setLink(range: TextSelection, href: string): void;
    removeLink(range: TextSelection): void;
};
export type ShortcutFrameProps = {
    children: ReactNode;
    editor: RichHostProps;
    parse: RichParser;
    editable: boolean;
    style: {
        minHeight: number;
    };
    onShortcut(event: {
        nativeEvent: {
            command: RichCommand;
        };
    }): void;
};
export type RichHostProps = {
    controlRef: RefObject<RichHandle | null>;
    value: string;
    label: string;
    testID?: string;
    id?: string;
    describedBy?: string;
    labelledBy?: string;
    invalid?: boolean;
    required?: boolean;
    hint?: string;
    disabled: boolean;
    readOnly: boolean;
    direction: 'ltr' | 'rtl';
    placeholder?: string;
    color: string;
    accent: string;
    muted: string;
    background: string;
    fontFamily?: string;
    fontSize: number;
    lineHeight: number;
    onFocus(): void;
    onBlur(): void;
    onChange(value: string): void;
    onState(state: RichState): void;
    onSelection(selection: TextSelection): void;
    onShortcut(command: RichCommand): void;
    frame: ComponentType<ShortcutFrameProps>;
};
export type RichAdapter = {
    parse: RichParser;
    safeLink: (url: string) => string | undefined;
    Host: ComponentType<RichHostProps>;
    frame: ComponentType<ShortcutFrameProps>;
};
//# sourceMappingURL=rich-text.d.ts.map
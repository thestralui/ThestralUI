import { type ReactNode } from 'react';
import english from './en.js';
import type { AdditionMessages } from './addition-keys.js';
import { type Messages } from './message-context.js';
type CoreMessageKey = 'dialog.close' | 'select.valueSeparator' | 'sheet.handle' | 'slider.minimum' | 'slider.maximum' | 'slider.value' | 'toast.region' | 'toast.close';
export type MessageCatalog = Pick<typeof english, CoreMessageKey> & Partial<typeof english> & AdditionMessages;
export declare function useComponentMessages<K extends keyof typeof english>(defaults: Pick<typeof english, K>): Readonly<Pick<typeof english, K>>;
export declare function useMessages(): Readonly<Messages>;
/** Component props override these messages. Omitted entries inherit the enclosing catalog. */
export declare function MessageProvider({ messages, children, }: {
    messages: Partial<MessageCatalog>;
    children?: ReactNode;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=MessageProvider.d.ts.map
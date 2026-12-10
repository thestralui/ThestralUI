import { type ReactNode } from 'react';
import english from './messages/en.js';
type CoreMessageKey = 'dialog.close' | 'select.valueSeparator' | 'sheet.handle' | 'slider.minimum' | 'slider.maximum' | 'slider.value' | 'toast.region' | 'toast.close';
export type MessageCatalog = Pick<typeof english, CoreMessageKey> & Partial<typeof english>;
export declare function useMessages(): Readonly<typeof english>;
/** Component props override these messages. Omitted entries inherit the enclosing catalog. */
export declare function MessageProvider({ messages, children, }: {
    messages: Partial<MessageCatalog>;
    children?: ReactNode;
}): import("react").JSX.Element;
export {};
//# sourceMappingURL=MessageProvider.d.ts.map
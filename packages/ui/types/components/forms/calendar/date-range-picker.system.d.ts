import { type CalendarBounds } from '../date-picker/civil-day.model.js';
import type { RangeDraft } from './date-range-picker.model.js';
export type RangeEditorProps = CalendarBounds & {
    draft: RangeDraft;
    setDraft: (value: RangeDraft) => void;
    label: string;
    startLabel: string;
    endLabel: string;
    locale?: string;
    direction?: 'ltr' | 'rtl';
    testID?: string;
    readOnly?: boolean;
};
export declare function RangeEditor({ draft, setDraft, testID, minimumDate, maximumDate, startLabel, endLabel, direction, locale, readOnly, }: RangeEditorProps): import("react").JSX.Element;
//# sourceMappingURL=date-range-picker.system.d.ts.map
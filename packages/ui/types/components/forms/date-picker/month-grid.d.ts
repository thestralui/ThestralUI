import type { Edit } from '../../control.types.js';
import { type CalendarBounds } from './civil-day.model.js';
type Props = Pick<Edit, 'direction' | 'locale' | 'label' | 'testID' | 'disabled' | 'readOnly' | 'typographyRole'> & CalendarBounds & {
    value: Date | null;
    end?: Date | null;
    onValueChange: (date: Date) => void;
    system?: boolean;
};
export declare function MonthGrid(props: Props): import("react").JSX.Element;
export {};
//# sourceMappingURL=month-grid.d.ts.map
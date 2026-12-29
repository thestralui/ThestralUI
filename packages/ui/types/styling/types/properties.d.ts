import type { CSSProperties } from 'react';
export type Properties<Length = string | number> = {
    [Key in keyof CSSProperties]: number extends CSSProperties[Key] ? Exclude<CSSProperties[Key], number> | Length : CSSProperties[Key];
};
//# sourceMappingURL=properties.d.ts.map
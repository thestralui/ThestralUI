import type { TextStyle as NativeTextStyle } from './types/native/index.js';
import type { StylePiece, TextStyle } from './types/types.js';
/** Resolves a style piece to a native/inline style object for compatibility props. */
export declare function useStyle(piece?: StylePiece | null): (NativeTextStyle & TextStyle) | undefined;
//# sourceMappingURL=useStyle.native.d.ts.map
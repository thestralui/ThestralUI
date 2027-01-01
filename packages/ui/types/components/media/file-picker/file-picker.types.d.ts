import type { FileRequest } from '@thestralui/contracts/input/files';
import type { AttachmentProps } from '../attachments/asset.types.js';
export type FilePickerProps = AttachmentProps<FileRequest> & {
    /** MIME types. A subtype of * accepts any subtype. */
    accept?: readonly string[];
    /** Allow browser file drops. Defaults to true. */
    dropZone?: boolean;
};
export type { FileRequest };
//# sourceMappingURL=file-picker.types.d.ts.map
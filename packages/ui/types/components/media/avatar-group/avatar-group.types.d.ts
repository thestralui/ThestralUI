import type { Frame } from '../../control.types.js';
export type AvatarPerson = {
    id: string;
    name: string;
    initials: string;
    uri?: string;
};
export type AvatarGroupProps = Frame & {
    people: readonly AvatarPerson[];
    /** Maximum visible people, at least one. Defaults to three. */
    limit?: number;
    showAll: () => void;
    /** Translate the entire overflow action, including plural forms. */
    more?: (remaining: number) => string;
    disabled?: boolean;
};
//# sourceMappingURL=avatar-group.types.d.ts.map
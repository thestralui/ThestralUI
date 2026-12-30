import type { ComponentType, ReactNode } from 'react';
export interface DialogRequest {
    title: string;
    message?: string;
    anchorID?: string;
    actions: readonly {
        id: string;
        title: string;
        role?: 'cancel' | 'destructive';
        disabled?: boolean;
    }[];
}
export interface AlertRequest extends DialogRequest {
    fields?: readonly {
        id: string;
        label?: string;
        placeholder?: string;
        value?: string;
        secure?: boolean;
    }[];
}
export interface DialogResult {
    /** Null when dismissed without activating a button. */
    action: string | null;
    values: Record<string, string>;
}
export interface SheetRestoration {
    sheetStateOwner(): number | null;
    readSheetState(key: string): string | null;
    writeOwnedSheetState(owner: number, key: string, value: string | null): void;
}
export interface Presentations {
    alert(request: AlertRequest & {
        id?: string;
    }): Promise<DialogResult>;
    dismissAlert(id: string): void;
    actionSheet(request: DialogRequest): Promise<DialogResult>;
    Sheet: ComponentType<{
        children?: ReactNode;
        open: boolean;
        detents: readonly number[];
        onDismiss(): void;
        onDetentChange?(index: number): void;
    }>;
    Popover: ComponentType<{
        children?: ReactNode;
        anchorID: string;
        open: boolean;
        onDismiss(): void;
    }>;
    restoration?: SheetRestoration;
}
//# sourceMappingURL=presentations.d.ts.map
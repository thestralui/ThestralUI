export type LayoutValue = {
	x: number;
	y: number;
	width: number;
	height: number;
	pageX: number;
	pageY: number;
};
export interface Layout<Host = unknown> {
	measureNode(node: Host, relativeTo?: Host | null): Promise<LayoutValue | null>;
	registerLayoutNode(node: Host, onChange: () => void, disableKey?: string): () => void;
	observeVisibility(node: Host, onChange: (visible: boolean) => void): () => void;
	observeSheetRows(node: Host): void | (() => void);
	compareOrder(a: Host, b: Host): number;
	measureText(node: Host, text: string): {
		width: number;
		height: number;
	};
	scrollTo(node: Host, x: number, y: number, animated: boolean): void;
}

//# sourceMappingURL=layout.d.ts.map
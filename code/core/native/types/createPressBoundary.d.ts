import React from "react";
import type { ViewInstance, ViewProps } from "react-native";
type PressBoundaryProps = ViewProps & {
	ref?: React.Ref<ViewInstance>;
	enabled?: boolean;
	stopPropagation?: boolean;
	debugName?: string | null;
};
export declare function createPressBoundary(claimExternalPressOwnership: (name?: string | null) => object, releaseExternalPressOwnership: (token: object, name?: string | null) => void, renderView: (props: ViewProps & {
	ref?: React.Ref<ViewInstance>;
}) => React.ReactNode): (props: PressBoundaryProps) => React.ReactNode;
export {};

//# sourceMappingURL=createPressBoundary.d.ts.map
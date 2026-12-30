type CloseRequest = () => void;
declare const ParentRequests: import("react").Context<Set<CloseRequest> | null>;
export declare function usePortalClose(visible: boolean, onRequestClose: CloseRequest | undefined, useEvent: (request: CloseRequest) => CloseRequest): {
    handlers: Set<CloseRequest>;
    requests: Set<CloseRequest>;
    active: boolean;
    dismiss: CloseRequest;
};
export { ParentRequests };
//# sourceMappingURL=usePortalClose.d.ts.map
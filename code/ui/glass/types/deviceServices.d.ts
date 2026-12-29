export declare function signInWithApple(): Promise<{
    user: string;
    authorizationCode?: string;
    identityToken?: string;
} | null>;
export declare function addWalletPass(_signedPassURL?: string): Promise<boolean>;
export declare function chooseLivePhoto(): Promise<string | null>;
export declare function canMakeApplePayment(_supportedNetworks?: readonly string[]): boolean;
export declare function authorizeApplePayment<Request, Authorization>(_request: Request, _process: (payment: Authorization) => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=deviceServices.d.ts.map
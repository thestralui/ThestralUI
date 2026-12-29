import { settleApplePayment, type ApplePaymentRequest, type ApplePaymentAuthorization } from './apple-payment.js';
type Services = NonNullable<Parameters<typeof settleApplePayment>[0]> & {
    signIn(): Promise<{
        user: string;
        authorizationCode?: string;
        identityToken?: string;
    } | null>;
    addPass(url: string | null): Promise<boolean>;
    choosePhoto(): Promise<string | null>;
    canPay(networks: readonly string[] | null): boolean;
};
export declare function createSystemServices(services: () => Services | undefined): {
    signInWithApple: () => Promise<{
        user: string;
        authorizationCode?: string;
        identityToken?: string;
    } | null>;
    addWalletPass: (signedPassURL?: string) => Promise<boolean>;
    chooseLivePhoto: () => Promise<string | null>;
    canMakeApplePayment: (supportedNetworks?: readonly string[]) => boolean;
    authorizeApplePayment: (request: ApplePaymentRequest, process: (payment: ApplePaymentAuthorization) => Promise<boolean>) => Promise<boolean>;
};
export {};
//# sourceMappingURL=services.d.ts.map
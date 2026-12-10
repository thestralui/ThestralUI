import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes.js';
export declare function settleApplePayment(host: {
    startPayment: (request: ApplePaymentRequest) => Promise<(ApplePaymentAuthorization & {
        authorizationID: string;
    }) | null>;
    finishPayment: (id: string, accepted: boolean) => Promise<boolean>;
} | undefined, request: ApplePaymentRequest, process: (payment: ApplePaymentAuthorization) => Promise<boolean>): Promise<boolean>;
//# sourceMappingURL=applePayment.d.ts.map
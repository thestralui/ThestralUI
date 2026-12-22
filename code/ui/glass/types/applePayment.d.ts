import type { ApplePaymentRequest, ApplePaymentAuthorization } from './systemServiceTypes.js';
type Authorization = ApplePaymentAuthorization & {
    authorizationID: string;
};
export declare function settleApplePayment(host: {
    startPayment: (request: ApplePaymentRequest) => Promise<Authorization | null>;
    cancelPayment?: (id: string) => Promise<void>;
    finishPayment: (id: string, accepted: boolean) => Promise<boolean | Authorization>;
} | undefined, request: ApplePaymentRequest, process: (payment: ApplePaymentAuthorization) => Promise<boolean>): Promise<boolean>;
export {};
//# sourceMappingURL=applePayment.d.ts.map
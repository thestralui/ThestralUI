export type ApplePaymentRequest = {
    merchantIdentifier: string;
    supportedNetworks?: readonly string[];
    countryCode: string;
    currencyCode: string;
    label: string;
    /** Decimal amount in major units. */
    amount: string;
};
export type ApplePaymentAuthorization = {
    transactionIdentifier: string;
    /** PassKit's encrypted payment data, encoded in base64 for the merchant processor. */
    paymentData: string;
};
type Authorization = ApplePaymentAuthorization & {
    authorizationID: string;
};
export declare function settleApplePayment(host: {
    startPayment: (request: ApplePaymentRequest) => Promise<Authorization | null>;
    cancelPayment?: (id: string) => Promise<void>;
    finishPayment: (id: string, accepted: boolean) => Promise<boolean | Authorization>;
} | undefined, request: ApplePaymentRequest, process: (payment: ApplePaymentAuthorization) => Promise<boolean>): Promise<boolean>;
export {};
//# sourceMappingURL=apple-payment.d.ts.map
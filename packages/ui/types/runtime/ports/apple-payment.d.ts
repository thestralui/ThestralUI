export type ApplePaymentRequest = {
    merchantIdentifier: string;
    supportedNetworks?: readonly string[];
    countryCode: string;
    currencyCode: string;
    label: string;
    amount: string;
};
export type ApplePaymentAuthorization = {
    transactionIdentifier: string;
    paymentData: string;
};
//# sourceMappingURL=apple-payment.d.ts.map
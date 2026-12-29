export type AuthoredTheme<T> = Omit<T, 'border-color-disabled'> & {
    'border-color-disabled'?: string;
};

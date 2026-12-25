export declare const filled: {
    readonly true: {
        readonly backgroundColor: 'background';
    };
};
export declare const outlined: {
    readonly true: {
        readonly borderWidth: 1;
        readonly borderColor: 'border-color';
    };
};
export declare const elevated: {
    readonly true: {
        readonly boxShadow: '0 2px 8px shadow-color';
    } | {
        readonly shadowColor: 'shadow-color';
        readonly shadowRadius: number;
        readonly shadowOffset: {
            width: number;
            height: number;
        };
    };
};
export declare const rounded: {
    readonly true: {
        readonly borderRadius: '4';
    };
};
export declare const interactive: {
    readonly true: {
        readonly backgroundColor: 'hover:background-hover press:background-press';
        readonly borderColor: 'hover:border-color-hover press:border-color-press disabled:border-color-disabled';
        readonly scale: 'press:0.97';
        readonly outlineColor: 'focus-visible:outline-color disabled:border-color-disabled';
        readonly outlineWidth: 'focus-visible:2px';
        readonly outlineStyle: 'focus-visible:solid';
    };
};
export declare const facets: {
    readonly filled: {
        readonly true: {
            readonly backgroundColor: 'background';
        };
    };
    readonly outlined: {
        readonly true: {
            readonly borderWidth: 1;
            readonly borderColor: 'border-color';
        };
    };
    readonly elevated: {
        readonly true: {
            readonly boxShadow: '0 2px 8px shadow-color';
        } | {
            readonly shadowColor: 'shadow-color';
            readonly shadowRadius: number;
            readonly shadowOffset: {
                width: number;
                height: number;
            };
        };
    };
    readonly rounded: {
        readonly true: {
            readonly borderRadius: '4';
        };
    };
    readonly interactive: {
        readonly true: {
            readonly backgroundColor: 'hover:background-hover press:background-press';
            readonly borderColor: 'hover:border-color-hover press:border-color-press disabled:border-color-disabled';
            readonly scale: 'press:0.97';
            readonly outlineColor: 'focus-visible:outline-color disabled:border-color-disabled';
            readonly outlineWidth: 'focus-visible:2px';
            readonly outlineStyle: 'focus-visible:solid';
        };
    };
};
//# sourceMappingURL=facets.d.ts.map
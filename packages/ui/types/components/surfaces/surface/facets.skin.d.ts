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
        readonly shadowColor: 'shadow-color';
        readonly shadowRadius: 8;
        readonly shadowOffset: {
            readonly width: 0;
            readonly height: 2;
        };
        readonly shadowOpacity?: 0 | undefined;
        readonly boxShadow?: "0 2px 8px shadow-color" | undefined;
    };
};
export declare const rounded: {
    readonly true: {
        readonly borderRadius: '4';
    };
};
export declare const interactive: {
    readonly true: {
        readonly borderColor: {
            readonly hover: 'border-color-hover';
            readonly press: 'border-color-press';
            readonly disabled: 'border-color-disabled';
        };
        readonly scale: {
            readonly press: 0.97;
        };
        readonly outlineColor: {
            readonly 'focus-visible': 'outline-color';
            readonly disabled: 'border-color-disabled';
        };
        readonly outlineWidth: {
            readonly 'focus-visible': 2;
        };
        readonly outlineStyle: {
            readonly 'focus-visible': 'solid';
        };
    } | {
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
            readonly shadowColor: 'shadow-color';
            readonly shadowRadius: 8;
            readonly shadowOffset: {
                readonly width: 0;
                readonly height: 2;
            };
            readonly shadowOpacity?: 0 | undefined;
            readonly boxShadow?: "0 2px 8px shadow-color" | undefined;
        };
    };
    readonly rounded: {
        readonly true: {
            readonly borderRadius: '4';
        };
    };
    readonly interactive: {
        readonly true: {
            readonly borderColor: {
                readonly hover: 'border-color-hover';
                readonly press: 'border-color-press';
                readonly disabled: 'border-color-disabled';
            };
            readonly scale: {
                readonly press: 0.97;
            };
            readonly outlineColor: {
                readonly 'focus-visible': 'outline-color';
                readonly disabled: 'border-color-disabled';
            };
            readonly outlineWidth: {
                readonly 'focus-visible': 2;
            };
            readonly outlineStyle: {
                readonly 'focus-visible': 'solid';
            };
        } | {
            readonly borderColor: 'hover:border-color-hover press:border-color-press disabled:border-color-disabled';
            readonly scale: 'press:0.97';
            readonly outlineColor: 'focus-visible:outline-color disabled:border-color-disabled';
            readonly outlineWidth: 'focus-visible:2px';
            readonly outlineStyle: 'focus-visible:solid';
        };
    };
};
//# sourceMappingURL=facets.skin.d.ts.map
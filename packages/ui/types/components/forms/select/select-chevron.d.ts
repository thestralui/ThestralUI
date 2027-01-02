export declare const selectChevron: {
    readonly backgroundImage: "linear-gradient(45deg, transparent calc(50% - 0.75px), currentColor calc(50% - 0.75px) calc(50% + 0.75px), transparent calc(50% + 0.75px)), linear-gradient(-45deg, transparent calc(50% - 0.75px), currentColor calc(50% - 0.75px) calc(50% + 0.75px), transparent calc(50% + 0.75px))";
    readonly backgroundRepeat: 'no-repeat';
    readonly backgroundSize: '5px 5px';
};
export declare function selectChevronInsets<Padding extends string>(padding: Padding): {
    readonly paddingInlineStart: Padding;
    readonly paddingInlineEnd: `calc(${Padding} + 20px)`;
    readonly backgroundPosition: `calc(100% - ${Padding} - 7.75px) 50%, calc(100% - ${Padding} - 3.25px) 50%`;
};
//# sourceMappingURL=select-chevron.d.ts.map
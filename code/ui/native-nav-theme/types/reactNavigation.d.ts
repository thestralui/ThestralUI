type NavigationPalette<Color> = {
    colors: {
        primary: Color;
        background: Color;
        card: Color;
        text: Color;
        border: Color;
        inactive?: Color;
    };
};
export declare function getNativeStackScreenOptions<Color>({ colors }: NavigationPalette<Color>): {
    headerStyle: {
        backgroundColor: Color;
    };
    headerTintColor: Color;
    headerTitleStyle: {
        color: Color;
    };
    headerLargeStyle: {
        backgroundColor: Color;
    };
    headerLargeTitleStyle: {
        color: Color;
    };
    contentStyle: {
        backgroundColor: Color;
    };
};
export declare function getTabScreenOptions<Color>({ colors }: NavigationPalette<Color>): {
    headerStyle: {
        backgroundColor: Color;
    };
    headerTintColor: Color;
    headerTitleStyle: {
        color: Color;
    };
    tabBarStyle: {
        backgroundColor: Color;
        borderTopColor: Color;
        shadowColor: Color;
    };
    tabBarActiveTintColor: Color;
    tabBarInactiveTintColor: Color;
    sceneStyle: {
        backgroundColor: Color;
    };
};
export {};
//# sourceMappingURL=reactNavigation.d.ts.map
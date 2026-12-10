import type { ReactNode } from 'react';
import {
    Extrapolation,
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    type SharedValue,
} from 'react-native-reanimated';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

export default function ShopStickyHeader({
    scrollY,
    children,
    style,
}: {
    scrollY: SharedValue<number>;
    children: ReactNode;
    style?: StyleProp<ViewStyle>;
}) {
    const backgroundStyle = useAnimatedStyle(() => {
        const progress = interpolate(
            scrollY.value,
            [0, 24],
            [0, 1],
            Extrapolation.CLAMP,
        );

        return {
            backgroundColor: interpolateColor(
                progress,
                [0, 1],
                ['rgba(33,27,22,0)', 'rgba(33,27,22,0.98)'],
            ),
            borderBottomColor: interpolateColor(
                progress,
                [0, 1],
                ['rgba(120,97,75,0)', 'rgba(120,97,75,0.75)'],
            ),
        };
    });

    return (
        <Animated.View style={[styles.container, style, backgroundStyle]}>
            {children}
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        zIndex: 1,
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
    },
});

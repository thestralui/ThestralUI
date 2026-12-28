package com.facebook.react.bridge;

// Detox 20.47 references this legacy interface. React Native 0.88 only runs its Fabric strategy.
public interface NotThreadSafeBridgeIdleDebugListener {
    void onBridgeDestroyed();
    void onTransitionToBridgeIdle();
    void onTransitionToBridgeBusy();
}

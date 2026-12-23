package com.thestralui.thestraluitestapp

import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsProvider

object NativeCrossPlatformFeatures {
    // Keep the stable Java animation backend that Espresso observes. Only the
    // reading-order scenario needs an experimental flag on the pinned runtime.
    @Suppress("INVISIBLE_MEMBER", "INVISIBLE_REFERENCE")
    @JvmStatic
    fun load() {
        val stable = ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android()
        val flags = object : ReactNativeFeatureFlagsProvider by stable {
            override fun enableAccessibilityOrder() = true
        }
        DefaultNewArchitectureEntryPoint.loadWithFeatureFlags(flags)
    }
}

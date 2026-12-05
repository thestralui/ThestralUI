package com.thestralui.thestraluitestapp;

import static org.junit.Assert.assertTrue;

import android.view.View;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.TextView;

import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.wix.detox.Detox;
import com.wix.detox.config.DetoxConfig;

import org.hamcrest.Description;
import org.hamcrest.Matcher;
import org.hamcrest.TypeSafeMatcher;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import androidx.annotation.Keep;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.filters.LargeTest;
import androidx.test.rule.ActivityTestRule;

@RunWith(AndroidJUnit4.class)
@LargeTest
public class DetoxTest {
    @Keep
    public static Matcher<View> textHeading() {
        return new TypeSafeMatcher<View>() {
            @Override
            public boolean matchesSafely(View view) {
                if (!(view instanceof TextView)) return false;
                AccessibilityNodeInfo info = view.createAccessibilityNodeInfo();
                try {
                    return info.isHeading();
                } finally {
                    info.recycle();
                }
            }

            @Override
            public void describeTo(Description description) {
                description.appendText("a TextView exposed as an accessibility heading");
            }
        };
    }

    @Rule
    public ActivityTestRule<MainActivity> mActivityRule = new ActivityTestRule<>(MainActivity.class, false, false);

    @Test
    public void runDetoxTests() {
        assertTrue("Detox must use Fabric synchronization", DefaultNewArchitectureEntryPoint.getFabricEnabled());
        DetoxConfig detoxConfig = new DetoxConfig();
        detoxConfig.idlePolicyConfig.masterTimeoutSec = 90;
        detoxConfig.idlePolicyConfig.idleResourceTimeoutSec = 60;
        detoxConfig.rnContextLoadTimeoutSec = 180;

        Detox.runTests(mActivityRule, detoxConfig);
    }
}

#!/usr/bin/env bash
set -eu

# Expo rewrites versionName and the JavaScript engine dependencies during prebuild.
node <<'NODE'
const fs = require('node:fs')
function insert(source, marker, addition) {
  if (source.includes(addition)) return source
  if (!marker.test(source)) throw Error('Missing Expo Gradle block: ' + marker)
  return source.replace(marker, (match) => match + '\n' + addition)
}
const projectFile = 'android/build.gradle'
const appFile = 'android/app/build.gradle'
const project = insert(
  fs.readFileSync(projectFile, 'utf8'),
  /allprojects\s*\{\s*repositories\s*\{/,
  '    maven { url "$rootDir/../../../node_modules/detox/Detox-android" }'
)
let app = insert(
  fs.readFileSync(appFile, 'utf8'),
  /defaultConfig\s*\{/,
  "        testBuildType System.getProperty('testBuildType', 'debug')\n        testInstrumentationRunner 'androidx.test.runner.AndroidJUnitRunner'"
)
app = insert(app, /^dependencies\s*\{/m,
  "    androidTestImplementation('com.wix:detox:+')\n    androidTestImplementation 'junit:junit:4.13.2'"
)
fs.writeFileSync(projectFile, project)
fs.writeFileSync(appFile, app)
NODE

# Create androidTest directory structure
mkdir -p android/app/src/androidTest/java/com/thestralui/thestraluitestapp

# Create DetoxTest.java
cat > android/app/src/androidTest/java/com/thestralui/thestraluitestapp/DetoxTest.java << 'DETOXTEST'
package com.thestralui.thestraluitestapp;

import com.wix.detox.Detox;
import com.wix.detox.config.DetoxConfig;

import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.filters.LargeTest;
import androidx.test.rule.ActivityTestRule;

@RunWith(AndroidJUnit4.class)
@LargeTest
public class DetoxTest {
    // Start in touch mode so programmatic input focus can open the keyboard.
    @Rule
    public ActivityTestRule<MainActivity> mActivityRule = new ActivityTestRule<>(MainActivity.class, true, false);

    @Test
    public void runDetoxTests() {
        DetoxConfig detoxConfig = new DetoxConfig();
        detoxConfig.idlePolicyConfig.masterTimeoutSec = 90;
        detoxConfig.idlePolicyConfig.idleResourceTimeoutSec = 60;
        detoxConfig.rnContextLoadTimeoutSec = 180;

        Detox.runTests(mActivityRule, detoxConfig);
    }
}
DETOXTEST

# Create AndroidManifest.xml for androidTest (fixes Android 12+ exported requirement)
cat > android/app/src/androidTest/AndroidManifest.xml << 'MANIFEST'
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Fix for Android 12+ requiring explicit android:exported -->
    <application>
        <activity
            android:name="androidx.test.core.app.InstrumentationActivityInvoker$BootstrapActivity"
            android:exported="true"
            tools:node="merge" />
        <activity
            android:name="androidx.test.core.app.InstrumentationActivityInvoker$EmptyActivity"
            android:exported="true"
            tools:node="merge" />
        <activity
            android:name="androidx.test.core.app.InstrumentationActivityInvoker$EmptyFloatingActivity"
            android:exported="true"
            tools:node="merge" />
    </application>

</manifest>
MANIFEST

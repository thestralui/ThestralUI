package com.thestralui.registry

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.margelo.nitro.thestralui.registry.thestraluiregistryOnLoad

// no react modules: this package exists so autolinking loads the C++ library,
// which registers the ThestralUIRegistry nitro hybrid on JNI_OnLoad
class ThestralUIRegistryPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? {
    return null
  }

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider {
    return ReactModuleInfoProvider { HashMap() }
  }

  companion object {
    init {
      thestraluiregistryOnLoad.initializeNative()
    }
  }
}

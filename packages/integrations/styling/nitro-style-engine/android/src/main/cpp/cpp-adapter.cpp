#include <fbjni/fbjni.h>
#include <jni.h>

#include "thestraluiregistryOnLoad.hpp"

// called by System.loadLibrary("thestraluiregistry"); registers all nitro hybrids
JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
  return facebook::jni::initialize(vm, []() {
    margelo::nitro::thestralui::registry::registerAllNatives();
  });
}

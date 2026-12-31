// native usecase registry (lazy). includes native-only usecases.
// AUTO-SHAPED lazy registry: each usecase module is required (and therefore
// evaluated) only when its component is first accessed, not when this index loads.
// Object.keys(useCases) lists names without evaluating any usecase (getters are not
// invoked by Object.keys); useCases[name] evaluates just that one. This avoids the
// per-launch eval of every usecase that made Detox app relaunches slow.
import type { ComponentType } from 'react'
import { demoLoaders } from '../families/demoLoaders'

const loaders: Record<string, () => ComponentType<any>> = {
  ...demoLoaders,
  PlatformDesignCase: () =>
    require('../../visual/native/PlatformDesignCase.native').PlatformDesignCase,
  NativeControlsCases: () =>
    require('../../visual/native/NativeControlsCases').NativeControlsCases,
  NativeVisualCases: () => require('../../visual/native/VisualCases').NativeVisualCases,
  AlertDialogFixture: () => require('../families/AlertDialogFixture').AlertDialogFixture,
  CoreSystemControlsFixture: () =>
    require('../families/CoreSystemControlsFixture').CoreSystemControlsFixture,
  KeyboardAvoidingViewFixture: () =>
    require('../families/KeyboardAvoidingViewFixture').KeyboardAvoidingViewFixture,
  GlassActionsFixture: () =>
    require('../families/GlassActionsFixture').GlassActionsFixture,
  GlassTripFixture: () => require('../families/GlassTripFixture').GlassTripFixture,
  GlassFixture: () => require('../families/GlassFixture').GlassFixture,
  StacksContentFixture: () =>
    require('../families/StacksContentFixture').StacksContentFixture,
  SheetSectionRailFixture: () =>
    require('../families/SheetSectionRailFixture').SheetSectionRailFixture,
  GlassSystemInputsFixture: () =>
    require('../families/GlassSystemInputsFixture').GlassSystemInputsFixture,
  BadgeFixture: () => require('../families/BadgeFixture').BadgeFixture,
  SelectFixture: () => require('../families/SelectFixture').SelectFixture,
  SheetFixture: () => require('../families/SheetFixture').SheetFixture,
  SkeletonFixture: () => require('../families/SkeletonFixture').SkeletonFixture,
  TabsFixture: () => require('../families/TabsFixture').TabsFixture,
  ToastFixture: () => require('../families/ToastFixture').ToastFixture,
  KeyboardAvoidingViewCase: () =>
    require('./KeyboardAvoidingViewCase').KeyboardAvoidingViewCase,
  NativeHostPropsCase: () => require('./NativeHostPropsCase').NativeHostPropsCase,
  ControlBoundsCase: () => require('./ControlBoundsCase').ControlBoundsCase,
  NarrowControlLabels: () => require('./NarrowControlLabels').NarrowControlLabels,
  NativeTouchTargetsCase: () => require('./ControlSizesCase').NativeTouchTargetsCase,
  PressTargetCase: () => require('./PressTargetCase').PressTargetCase,
  CombinedFormScreen: () => require('./CombinedFormScreen').CombinedFormScreen,
  NativeCrossPlatformButton: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformButton,
  NativeCrossPlatformCheckbox: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformCheckbox,
  NativeCrossPlatformDialog: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformDialog,
  NativeCrossPlatformListItem: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformListItem,
  NativeCrossPlatformRadioGroup: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformRadioGroup,
  NativeCrossPlatformSelect: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSelect,
  NativeCrossPlatformSlider: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSlider,
  NativeCrossPlatformSwitch: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformSwitch,
  NativeCrossPlatformTabs: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformTabs,
  NativeCrossPlatformToast: () =>
    require('./NativeCrossPlatformScenarios').NativeCrossPlatformToast,
  NativeCrossPlatformAppearance: () =>
    require('./NativeCrossPlatformAppearance.native').NativeCrossPlatformAppearance,
  NativeCrossPlatformField: () =>
    require('./NativeCrossPlatformAppearance.native').NativeCrossPlatformField,
  StyleCompatCase: () => require('./StyleCompatCase').StyleCompatCase,
  FirstThemeChangeCase: () => require('./FirstThemeChangeCase').FirstThemeChangeCase,
  ThemeUpdateNativeCase: () => require('./ThemeUpdateNativeCase').ThemeUpdateNativeCase,
  NativeRegistryParityCase: () =>
    require('./NativeRegistryParityCase').NativeRegistryParityCase,
  NativeRegistryRuntimeClonesCase: () =>
    require('./NativeRegistryRuntimeClonesCase').NativeRegistryRuntimeClonesCase,
  NativeRegistryFreezeRevealCase: () =>
    require('./NativeRegistryFreezeRevealCase').NativeRegistryFreezeRevealCase,
  NativeRegistryCorrectnessCase: () =>
    require('./NativeRegistryCorrectnessCase').NativeRegistryCorrectnessCase,
  AccordionDefaultOpenCase: () =>
    require('./AccordionDefaultOpenCase').AccordionDefaultOpenCase,
  Benchmark: () => require('./Benchmark').Benchmark,
  FastListBench: () => require('./FastListBench').FastListBench,
  CompilerExtraction: () => require('./CompilerExtraction').CompilerExtraction,
  CompilerTernaryActive: () => require('./CompilerTernaryActive').CompilerTernaryActive,
  DialogSheetAdaptHandoffCase: () =>
    require('./DialogSheetAdaptHandoffCase').DialogSheetAdaptHandoffCase,
  AdaptLiveSlotSpikeCase: () =>
    require('./AdaptLiveSlotSpikeCase').AdaptLiveSlotSpikeCase,
  Example: () => require('./Example').Example,
  FieldValidatedSignupCase: () =>
    require('./FieldValidatedSignupCase').FieldValidatedSignupCase,
  GroupPressNative: () => require('./GroupPressNative').GroupPressNative,
  GroupPressTransitionMatrix: () =>
    require('./GroupPressTransitionMatrix').GroupPressTransitionMatrix,
  MediaQueryGtMd: () => require('./MediaQueryGtMd').MediaQueryGtMd,
  NativeMenuControlledCase: () =>
    require('./NativeMenuControlledCase').NativeMenuControlledCase,
  MenuRadioGroupCase: () => require('./MenuRadioGroupCase').MenuRadioGroupCase,
  NativeMixedDriverCase: () => require('./NativeMixedDriverCase').NativeMixedDriverCase,
  NativePortalTest: () => require('./NativePortalTest').NativePortalTest,
  PointerEventsCase: () => require('./PointerEventsCase').PointerEventsCase,
  PressStyleNative: () => require('./PressStyleNative').PressStyleNative,
  PressStyleScrollStuck: () => require('./PressStyleScrollStuck').PressStyleScrollStuck,
  SelectAndroidOnPress: () => require('./SelectAndroidOnPress').SelectAndroidOnPress,
  SelectMultipleCase: () => require('./SelectMultipleCase').SelectMultipleCase,
  SelectRemount: () => require('./SelectRemount').SelectRemount,
  ShorthandVariables: () => require('./ShorthandVariables').ShorthandVariables,
  SheetDragResistCase: () => require('./SheetDragResistCase').SheetDragResistCase,
  SheetKeyboardDragCase: () => require('./SheetKeyboardDragCase').SheetKeyboardDragCase,
  SheetKeyboardFitContentCase: () =>
    require('./SheetKeyboardFitContentCase').SheetKeyboardFitContentCase,
  SheetScrollableDrag: () => require('./SheetScrollableDrag').SheetScrollableDrag,
  SheetFit3pcNativeRepro: () =>
    require('./SheetFit3pcNativeRepro').SheetFit3pcNativeRepro,
  SheetPressRegressionCase: () =>
    require('./SheetPressRegressionCase').SheetPressRegressionCase,
  TabsOnInteraction: () => require('./TabsOnInteraction').TabsOnInteraction,
  ThemeChangeBasic: () => require('./ThemeChangeBasic').ThemeChangeBasic,
  ThemeMutation: () => require('./ThemeMutation').ThemeMutation,
  ThemeLevels: () => require('./ThemeLevels').ThemeLevels,
  ToastMultipleCase: () => require('./ToastMultipleCase').ToastMultipleCase,
  NestedPressExclusive: () => require('./NestedPressExclusive').NestedPressExclusive,
  NativeCrossPlatformInteraction: () =>
    require('./NativeCrossPlatformInteraction.native').NativeCrossPlatformInteraction,
}

export const useCases: Record<string, ComponentType<any>> = {}
for (const key of Object.keys(loaders)) {
  Object.defineProperty(useCases, key, {
    enumerable: true,
    configurable: true,
    get: () => loaders[key](),
  })
}

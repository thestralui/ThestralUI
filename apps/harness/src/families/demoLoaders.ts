// Both test-app registries load these examples on demand.
export const demoLoaders = {
  AccordionDemoFixture: () => require('./AccordionDemoFixture').AccordionDemoFixture,
  AdaptDemoFixture: () => require('./AdaptDemoFixture').AdaptDemoFixture,
  AlertDialogDemoFixture: () =>
    require('./AlertDialogDemoFixture').AlertDialogDemoFixture,
  AnchorDemoFixture: () => require('./AnchorDemoFixture').AnchorDemoFixture,
  AnimateDemoFixture: () => require('./AnimateDemoFixture').AnimateDemoFixture,
  AnimatePresenceDemoFixture: () =>
    require('./AnimatePresenceDemoFixture').AnimatePresenceDemoFixture,
  AudioPlayerCase: () => require('../usecases/AudioPlayerCase').AudioPlayerCase,
  AvatarDemoFixture: () => require('./AvatarDemoFixture').AvatarDemoFixture,
  AvatarGroupCase: () => require('../usecases/AvatarGroupCase').AvatarGroupCase,
  ButtonDemoFixture: () => require('./ButtonDemoFixture').ButtonDemoFixture,
  CardDemoFixture: () => require('./CardDemoFixture').CardDemoFixture,
  CarouselCase: () => require('../usecases/CarouselCase').CarouselCase,
  ChartCase: () => require('../usecases/ChartCase').ChartCase,
  CheckboxDemoFixture: () => require('./CheckboxDemoFixture').CheckboxDemoFixture,
  CodeInputCase: () => require('../usecases/CodeInputCase').CodeInputCase,
  CollapsibleDemoFixture: () =>
    require('./CollapsibleDemoFixture').CollapsibleDemoFixture,
  ContextMenuDemoFixture: () =>
    require('./ContextMenuDemoFixture').ContextMenuDemoFixture,
  DialogDemoFixture: () => require('./DialogDemoFixture').DialogDemoFixture,
  DismissableDemoFixture: () =>
    require('./DismissableDemoFixture').DismissableDemoFixture,
  DrawerCase: () => require('../usecases/DrawerCase').DrawerCase,
  EnsureFlexedDemoFixture: () =>
    require('./EnsureFlexedDemoFixture').EnsureFlexedDemoFixture,
  FieldDemoFixture: () => require('./FieldDemoFixture').FieldDemoFixture,
  FieldsetDemoFixture: () => require('./FieldsetDemoFixture').FieldsetDemoFixture,
  FilePickerCase: () => require('../usecases/FilePickerCase').FilePickerCase,
  FocusGuardDemoFixture: () => require('./FocusGuardDemoFixture').FocusGuardDemoFixture,
  FocusScopeDemoFixture: () => require('./FocusScopeDemoFixture').FocusScopeDemoFixture,
  FormDemoFixture: () => require('./FormDemoFixture').FormDemoFixture,
  GaugeCase: () => require('../usecases/GaugeCase').GaugeCase,
  GroupDemoFixture: () => require('./GroupDemoFixture').GroupDemoFixture,
  InputAdornmentsCase: () =>
    require('../usecases/InputAdornmentsCase').InputAdornmentsCase,
  InputDemoFixture: () => require('./InputDemoFixture').InputDemoFixture,
  LabelDemoFixture: () => require('./LabelDemoFixture').LabelDemoFixture,
  LinearGradientDemoFixture: () =>
    require('./LinearGradientDemoFixture').LinearGradientDemoFixture,
  ListItemDemoFixture: () => require('./ListItemDemoFixture').ListItemDemoFixture,
  MediaPickerCase: () => require('../usecases/MediaPickerCase').MediaPickerCase,
  MenuDemoFixture: () => require('./MenuDemoFixture').MenuDemoFixture,
  NumberFieldCase: () => require('../usecases/NumberFieldCase').NumberFieldCase,
  PhoneFieldCase: () => require('../usecases/PhoneFieldCase').PhoneFieldCase,
  PopoverDemoFixture: () => require('./PopoverDemoFixture').PopoverDemoFixture,
  PopperDemoFixture: () => require('./PopperDemoFixture').PopperDemoFixture,
  PortalDemoFixture: () => require('./PortalDemoFixture').PortalDemoFixture,
  ProgressDemoFixture: () => require('./ProgressDemoFixture').ProgressDemoFixture,
  ProviderDemoFixture: () => require('./ProviderDemoFixture').ProviderDemoFixture,
  QRCodeCase: () => require('../usecases/QRCodeCase').QRCodeCase,
  RadioGroupDemoFixture: () => require('./RadioGroupDemoFixture').RadioGroupDemoFixture,
  RatingCase: () => require('../usecases/RatingCase').RatingCase,
  ReactNativeWebDemoFixture: () =>
    require('./ReactNativeWebDemoFixture').ReactNativeWebDemoFixture,
  RemoveScrollDemoFixture: () =>
    require('./RemoveScrollDemoFixture').RemoveScrollDemoFixture,
  ReorderableListCase: () =>
    require('../usecases/ReorderableListCase').ReorderableListCase,
  ResizablePanesCase: () => require('../usecases/ResizablePanesCase').ResizablePanesCase,
  RichTextCase: () => require('../usecases/RichTextCase').RichTextCase,
  RovingFocusDemoFixture: () =>
    require('./RovingFocusDemoFixture').RovingFocusDemoFixture,
  SelectDemoFixture: () => require('./SelectDemoFixture').SelectDemoFixture,
  SeparatorDemoFixture: () => require('./SeparatorDemoFixture').SeparatorDemoFixture,
  ShapesDemoFixture: () => require('./ShapesDemoFixture').ShapesDemoFixture,
  SheetDemoFixture: () => require('./SheetDemoFixture').SheetDemoFixture,
  SignaturePadCase: () => require('../usecases/SignaturePadCase').SignaturePadCase,
  SliderDemoFixture: () => require('./SliderDemoFixture').SliderDemoFixture,
  SlotDemoFixture: () => require('./SlotDemoFixture').SlotDemoFixture,
  SpacerDemoFixture: () => require('./SpacerDemoFixture').SpacerDemoFixture,
  StacksDemoFixture: () => require('./StacksDemoFixture').StacksDemoFixture,
  StepsCase: () => require('../usecases/StepsCase').StepsCase,
  SurfaceDemoFixture: () => require('./SurfaceDemoFixture').SurfaceDemoFixture,
  SwipeActionRowCase: () => require('../usecases/SwipeActionRowCase').SwipeActionRowCase,
  SwitchDemoFixture: () => require('./SwitchDemoFixture').SwitchDemoFixture,
  TabsDemoFixture: () => require('./TabsDemoFixture').TabsDemoFixture,
  TextDemoFixture: () => require('./TextDemoFixture').TextDemoFixture,
  ThemeDemoFixture: () => require('./ThemeDemoFixture').ThemeDemoFixture,
  ThestralUIProviderDemoFixture: () =>
    require('./ThestralUIProviderDemoFixture').ThestralUIProviderDemoFixture,
  TimelineCase: () => require('../usecases/TimelineCase').TimelineCase,
  ToastDemoFixture: () => require('./ToastDemoFixture').ToastDemoFixture,
  ToggleGroupDemoFixture: () =>
    require('./ToggleGroupDemoFixture').ToggleGroupDemoFixture,
  TooltipDemoFixture: () => require('./TooltipDemoFixture').TooltipDemoFixture,
  VideoPlayerCase: () => require('../usecases/VideoPlayerCase').VideoPlayerCase,
  VisuallyHiddenDemoFixture: () =>
    require('./VisuallyHiddenDemoFixture').VisuallyHiddenDemoFixture,
  ZIndexStackDemoFixture: () =>
    require('./ZIndexStackDemoFixture').ZIndexStackDemoFixture,
}

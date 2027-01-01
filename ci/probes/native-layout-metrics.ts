import { writeFileSync } from 'node:fs'

// Glass and navigation share one Apple target. Define their common point values
// once and keep all three groups disjoint in the generated enum.
const apple = { minimumHitTarget: 44, minimumFittingDimension: 1 }
const glass = {
  segmentSelectionClearance: 3,
  buttonImageGap: 5,
  buttonOutlineWidth: 1,
  directionalDisclosureXHeight: 0.8,
  roundedButtonRadius: 12,
  listRowEstimate: 48,
  accessoryGap: 8,
  compactRowLineHeight: 28,
  listAccessorySymbol: 21,
  popoverWidth: 360,
  maximumPopoverHeight: 680,
  minimumSheetHeight: 72,
  sheetHandleInset: 20,
  circularGaugeSize: 52,
  linearGaugeHeight: 18,
  gaugeLabelGap: 6,
  chartBarRadius: 2,
  chartAxisSpacing: 6,
}
const navigation = {
  profileImageSize: 34,
  itemSymbolSize: 18,
  itemImageSize: 20,
  titleLineGap: 1,
  titleImageGap: 5,
  titleVerticalInset: 9,
  titleHorizontalInset: 8,
  avatarStroke: 1,
  compactActionGap: 6,
  actionLabelReservation: 52,
  itemVerticalInset: 2,
  glassItemHorizontalInset: 3,
  plainItemLeadingInset: 4,
  plainItemImageGap: 10,
  searchAccessorySymbol: 13,
  searchAccessoryGap: 4,
  searchAccessoryVerticalInset: 2,
  searchAccessoryLeadingInset: 6,
  searchAccessoryTrailingInset: 8,
  searchAccessoryMargin: 7,
  compactSearchTopInset: 3,
}
const material = {
  zero: 0,
  minimumFittingDimension: 1,
  minimumHitTarget: 48,
  largeButtonTarget: 56,
  extraLargeButtonTarget: 64,
  listItemInset: 16,
  twoLineListHeight: 72,
  cardContentInset: 16,
  cardContentGap: 8,
  bodyMediumSize: 14,
  titleLargeSize: 22,
  capacityTrackThickness: 8,
  colorSwatchSize: 24,
  pickerGap: 8,
  dialogInset: 24,
  dialogContentGap: 12,
  dialogSubtitleGap: 4,
  actionSheetBottomInset: 8,
  actionSheetRowHeight: 56,
  dialogMaxWidth: 560,
  dialogSwatchRadius: 12,
  dialogSwatchHeight: 40,
  chartAxisGutter: 8,
  chartPlotInset: 4,
  chartAxisTopInset: 2,
  chartLabelGap: 6,
  chartAxisLabelOffset: 5,
  chartBarMaximum: 42,
  chartLineWidth: 2.5,
  chartBarRadius: 2,
  chartPointRadius: 4,
  chartLabelInset: 2,
  segmentDividerPixels: 1,
}

const notice = '// Generated from ci/probes/native-layout-metrics.ts.\n'
function swift() {
  const metrics = new Map<string, number>()
  for (const group of [apple, glass, navigation]) {
    for (const [name, value] of Object.entries(group)) {
      if (metrics.has(name)) throw Error('Duplicate Apple layout metric: ' + name)
      metrics.set(name, value)
    }
  }
  return (
    notice +
    'import CoreGraphics\n\nenum PlatformLayout {\n' +
    [...metrics]
      .map(([name, value]) => '  static let ' + name + ': CGFloat = ' + value)
      .join('\n') +
    '\n}\n'
  )
}
function kotlin(metrics: Record<string, number>) {
  return (
    notice +
    'package ui.thestral.presentation\n\ninternal object PlatformLayout {\n' +
    Object.entries(metrics)
      .map(
        ([name, value]) =>
          '  const val ' + name + ' = ' + value + (Number.isInteger(value) ? '' : 'f')
      )
      .join('\n') +
    '\n}\n'
  )
}

export const nativeMetricFiles = new Map([
  ['packages/integrations/system-ui/expo-modules/ios/PlatformLayout.swift', swift()],
  [
    'packages/integrations/system-ui/expo-modules/android/src/main/java/ui/thestral/presentation/PlatformLayout.kt',
    kotlin(material),
  ],
])

if (import.meta.main && process.argv.includes('--write')) {
  for (const [path, source] of nativeMetricFiles) writeFileSync(path, source)
}

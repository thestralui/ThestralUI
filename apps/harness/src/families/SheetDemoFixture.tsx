import {
  Sheet,
  SheetRoot,
  SheetControlled,
  SheetController,
  SheetControllerContext,
  ParentSheetContext,
  SheetInsideSheetContext,
  SheetBackground,
  SheetContainer,
  SheetScrollView,
  SheetHandle,
  SheetOverlay,
} from '@thestralui/ui/components/overlays/sheet/index'
import {
  Sheet as UiSheet,
  SheetRoot as UiSheetRoot,
  SheetControlled as UiSheetControlled,
  SheetController as UiSheetController,
  SheetControllerContext as UiSheetControllerContext,
  ParentSheetContext as UiParentSheetContext,
  SheetInsideSheetContext as UiSheetInsideSheetContext,
  SheetBackground as UiSheetBackground,
  SheetContainer as UiSheetContainer,
  SheetScrollView as UiSheetScrollView,
  SheetHandle as UiSheetHandle,
  SheetOverlay as UiSheetOverlay,
} from 'thestralui/unstyled'
import {
  Sheet as BundleSheet,
  SheetRoot as BundleSheetRoot,
  SheetControlled as BundleSheetControlled,
  SheetController as BundleSheetController,
  SheetControllerContext as BundleSheetControllerContext,
  ParentSheetContext as BundleParentSheetContext,
  SheetInsideSheetContext as BundleSheetInsideSheetContext,
  SheetBackground as BundleSheetBackground,
  SheetContainer as BundleSheetContainer,
  SheetScrollView as BundleSheetScrollView,
  SheetHandle as BundleSheetHandle,
  SheetOverlay as BundleSheetOverlay,
} from 'thestralui'
import { useState } from 'react'
import { Button, Text, YStack } from 'thestralui'
import { DemoVariants } from './DemoVariants'

const variants = [
  {
    label: 'Package',
    Sheet: Sheet,
    Root: SheetRoot,
    Controlled: SheetControlled,
    Controller: SheetController,
    Context: SheetControllerContext,
    Parent: ParentSheetContext,
    Inside: SheetInsideSheetContext,
    Background: SheetBackground,
    Container: SheetContainer,
    ScrollView: SheetScrollView,
    Handle: SheetHandle,
    Overlay: SheetOverlay,
  },
  {
    label: 'UI',
    Sheet: UiSheet,
    Root: UiSheetRoot,
    Controlled: UiSheetControlled,
    Controller: UiSheetController,
    Context: UiSheetControllerContext,
    Parent: UiParentSheetContext,
    Inside: UiSheetInsideSheetContext,
    Background: UiSheetBackground,
    Container: UiSheetContainer,
    ScrollView: UiSheetScrollView,
    Handle: UiSheetHandle,
    Overlay: UiSheetOverlay,
  },
  {
    label: 'Bundle',
    Sheet: BundleSheet,
    Root: BundleSheetRoot,
    Controlled: BundleSheetControlled,
    Controller: BundleSheetController,
    Context: BundleSheetControllerContext,
    Parent: BundleParentSheetContext,
    Inside: BundleSheetInsideSheetContext,
    Background: BundleSheetBackground,
    Container: BundleSheetContainer,
    ScrollView: BundleSheetScrollView,
    Handle: BundleSheetHandle,
    Overlay: BundleSheetOverlay,
  },
]

type Parts = (typeof variants)[number]

export function SheetDemoFixture() {
  return (
    <DemoVariants title="Plan a rail journey" variants={variants}>
      {(parts) => <TripPlanner {...parts} />}
    </DemoVariants>
  )
}

const tripLayer = { zIndex: 100_100 }
const panels = {
  itinerary: ['Morning train', 'Harbour walk', 'Evening ferry'],
  tickets: ['Rail pass', 'Ferry reservation'],
  packing: ['Day pack', 'Raincoat', 'Water bottle'],
}

type Panel = keyof typeof panels

function TripPlanner(parts: Parts) {
  const { Controller, Parent, Inside } = parts
  const [panel, setPanel] = useState<Panel>('itinerary')
  const [open, setOpen] = useState(false)
  const [showingSheet, setShowingSheet] = useState(false)
  const show = (name: Panel) => {
    setPanel(name)
    setOpen(true)
  }
  return (
    <YStack gap="2">
      <Button disabled={showingSheet} onPress={() => show('itinerary')}>
        Open itinerary
      </Button>
      <Button disabled={showingSheet} onPress={() => show('tickets')}>
        View tickets
      </Button>
      <Button disabled={showingSheet} onPress={() => show('packing')}>
        Packing list
      </Button>
      <Parent.Provider value={tripLayer}>
        <Inside.Provider value={setShowingSheet}>
          <Controller open={open} onOpenChange={setOpen}>
            <TripSheet {...parts} panel={panel} />
          </Controller>
        </Inside.Provider>
      </Parent.Provider>
    </YStack>
  )
}

function TripSheet({
  panel,
  Sheet,
  Root,
  Controlled,
  Context,
  Overlay,
  Handle,
  Container,
  Background,
  ScrollView,
}: Parts & {
  panel: Panel
}) {
  const controller = Context.useStyledContext()
  const PanelRoot =
    panel === 'itinerary' ? Controlled : panel === 'tickets' ? Root : Sheet
  return (
    <PanelRoot
      key={panel}
      modal
      aria-label={panel}
      snapPoints={panel === 'tickets' ? [50] : [65, 35]}
      dismissOnSnapToBottom
    >
      <Overlay backgroundColor="shadow-color" opacity={0.45} />
      <Handle
        backgroundColor="color-8"
        height={8}
        borderRadius="4"
        marginHorizontal="35%"
      />
      <Container p="4" gap="3">
        <Background backgroundColor="background" />
        <ScrollView>
          {panels[panel].map((row) => (
            <Text key={row} p="3">
              {row}
            </Text>
          ))}
        </ScrollView>
        <Button onPress={() => controller.onOpenChange?.(false)}>Back to trip</Button>
      </Container>
    </PanelRoot>
  )
}

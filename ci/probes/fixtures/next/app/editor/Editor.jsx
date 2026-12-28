'use client'

import { defaultConfig } from '@thestralui/config/v6'
import { useEffect, useState } from 'react'
import {
  Accordion,
  Anchor,
  Button,
  Dialog,
  Input,
  Label,
  Tabs,
  ThestralUIProvider,
  createThestralUI,
} from 'thestralui'

const config = createThestralUI(defaultConfig)

export default function Editor({ shortcutId, children }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return (
    <ThestralUIProvider config={config} defaultTheme="light">
      <main data-ready={ready}>
        <h1>Project editor</h1>
        <Anchor href="#notes">Jump to notes</Anchor>
        <Label htmlFor="project-title">Project title</Label>
        <Input id="project-title" placeholder="Working title" />
        <Dialog modal>
          <Dialog.Trigger asChild>
            <Button minHeight="4">Review project</Button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.FocusScope>
              <Dialog.Content>
                <Dialog.Title>Review details</Dialog.Title>
                <Dialog.Description>Check the title before saving.</Dialog.Description>
                <Dialog.Close asChild>
                  <Button aria-label="Close review" aria-describedby={shortcutId}>
                    Close review
                  </Button>
                </Dialog.Close>
                {children}
              </Dialog.Content>
            </Dialog.FocusScope>
          </Dialog.Portal>
        </Dialog>
        <Tabs defaultValue="summary">
          <Tabs.List aria-label="Project sections">
            <Tabs.Tab value="summary">Summary</Tabs.Tab>
          </Tabs.List>
          <Tabs.Content value="summary">Current project summary</Tabs.Content>
        </Tabs>
        <Accordion type="single" defaultValue="notes" id="notes">
          <Accordion.Item value="notes">
            <Accordion.Trigger>Notes</Accordion.Trigger>
            <Accordion.Content>Original project notes</Accordion.Content>
          </Accordion.Item>
        </Accordion>
      </main>
    </ThestralUIProvider>
  )
}

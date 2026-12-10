import { MessageProvider, Dialog, Button } from 'thestralui'

export function MessageCatalogFixture() {
  return (
    <MessageProvider messages={{ 'dialog.close': 'Cerrar' }}>
      <Dialog>
        <Dialog.Trigger asChild>
          <Button>Abrir</Button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Content>
            <Dialog.Title>Preferencias</Dialog.Title>
            <Dialog.Description>Opciones de idioma</Dialog.Description>
            <Dialog.Close>Cerrar</Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </MessageProvider>
  )
}

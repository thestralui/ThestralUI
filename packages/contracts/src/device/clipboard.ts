// Menu delegates copying a selection to the browser clipboard or native host.
export type CopySelection = (text: string) => Promise<void>

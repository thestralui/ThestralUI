// Anchor, breadcrumbs and map open destinations through the browser or native link handler.
export interface Links {
  openURL(url: string): Promise<void>
}

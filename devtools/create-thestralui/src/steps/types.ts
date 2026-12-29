export type ExtraSteps = (args: {
  isFullClone: boolean
  projectPath: string
}) => Promise<void>

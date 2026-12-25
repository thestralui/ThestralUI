// React Native's modern renderer batches updates without a DOM dispatcher.
export function batchUpdates(run: () => void): void {
  run()
}

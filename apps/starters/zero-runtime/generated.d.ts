// The zero-runtime plugin creates this component module during the build.
declare module '*/DetailsIsland.loader' {
  const Island: import('react').ComponentType<{ 'data-testid'?: string }>
  export default Island
}

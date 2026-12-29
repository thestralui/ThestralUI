# @thestralui/animations-motion

Motion animation driver for ThestralUI, powered by the [Motion](https://motion.dev) library and the Web Animations API (WAAPI).

## Features

- **Hybrid Engine**: Combines JavaScript animations with native WAAPI for GPU-accelerated performance
- **Spring Physics**: Natural, physics-based animations with intuitive `damping`, `stiffness`, and `mass` parameters
- **Independent Transforms**: Animate `x`, `y`, `scale`, `rotate` properties separately with different configurations
- **Compositor Thread**: Runs animations smoothly even when the main thread is busy
- **Web-Only**: Optimized for modern web browsers with WAAPI support

## Installation

```bash
yarn add @thestralui/animations-motion motion
```

## Usage

Add to your ThestralUI configuration:

```tsx
import { createAnimations } from '@thestralui/animations-motion'
import { createThestralUI } from 'thestralui'

export default createThestralUI({
  animations: createAnimations({
    bouncy: {
      type: 'spring',
      damping: 9,
      mass: 0.9,
      stiffness: 150,
    },
    quick: {
      type: 'spring',
      damping: 20,
      mass: 1.2,
      stiffness: 250,
    },
    '100ms': {
      duration: 100,
    },
  }),
  // ...
})
```

## Animation Types

### Spring Animations

```tsx
{
  type: 'spring',
  damping: 10,    // Higher = less bouncy
  stiffness: 100, // Higher = faster
  mass: 1,        // Higher = more inertia
}
```

### Tween Animations

```tsx
{
  duration: 200, // Duration in milliseconds
}
```

## Documentation

See the [Motion driver guide](../../../docs/reference/core/animations-motion.mdx) for configuration and examples.

# ThestralUI with Next.js Turbopack

Turbopack cannot host ThestralUI's graph-aware compiler or emit its virtual CSS.
This fixture uses the supported v3 path: the ThestralUI CLI precompiles the source
tree, runs Next.js, then restores the source and generated CSS on exit.

```json
{
  "scripts": {
    "dev": "thestralui build --target web ./src -- next dev --turbopack",
    "build": "thestralui build --target web ./src -- next build"
  }
}
```

The generated CSS is imported as a normal file, so Turbopack does not need a
ThestralUI loader or plugin. This fixture intentionally has no dependency on
`@thestralui/next-plugin`.

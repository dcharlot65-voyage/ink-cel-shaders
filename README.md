# ink-cel-shaders

Production stylized **Comic Ink**, **Anime Cel**, rotated halftone, Sobel silhouette outline, and `12fps` / `8fps` stepped-motion animation toolkit in GLSL and WGSL used across PlayDimension Studio and flagship worlds.

## Capabilities

- **Look Modes**: Pre-tuned `comic` (3-band cel + rotated halftone dot screen + subpixel print offset + bold ink silhouette), `anime` (4-band crisp cel + strong rim specular), and `stylized` presets.
- **Stepped Character Motion (`steppedTime`)**: Quantizes skeletal/morph animation to `12fps` (twos) or `8fps` (threes) while keeping 60 Hz camera and physics silky smooth.
- **Dual GLSL + WGSL Fragment Shaders**: Drop-in post-process and surface pipelines for WebGL2 and WebGPU (`wgpu`).

## Verification

```bash
npm test
```

## License

Dual-licensed under [MIT](./LICENSE-MIT) OR [Apache-2.0](./LICENSE-APACHE), copyright Voyage Tracable, LLC ([voyagetracable.com](https://voyagetracable.com)).

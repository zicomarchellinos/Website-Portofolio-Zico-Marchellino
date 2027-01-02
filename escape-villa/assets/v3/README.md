# Bali Nightmare v3.0

- villa.glb contains original Palm and Rattan meshes made for this game. grain512.webp and grain2048.webp are original procedural wood grain maps. The larger map is requested only for Tinggi. No external asset host is required.
- night.webp is original AI-generated lobby artwork. It is a still illustration, separate from gameplay.
- Existing home textures and sprites keep their original CC0 credits in assets/LICENSES.md.
- GLTFLoader, BufferGeometryUtils and Reflector come from https://github.com/mrdoob/three.js/tree/r160/examples/jsm with module imports adjusted for local hosting. See src/vendor/LICENSE-three.txt for MIT terms.

## Checks

Load the site over HTTP. Check Mulai bermain, Pengaturan, Panduan, and Kembali. Start Explore, walk forward, open the front door and switch quality in pause. Tinggi uses nearby real-time mirrors if EXT_color_buffer_float is available. Check both floors and return to the lobby. Start Survival to check the timer and ghost. With WebGL disabled the lobby reports MODE RINGAN and the same map and game rules use a simpler Canvas raycaster.

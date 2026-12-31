# Terrain sources

The game serves local WebP conversions of the following CC0 material scans. Albedo maps are 1024 pixels square and OpenGL normal maps are 512 pixels square.

- [Grass001](https://ambientcg.com/view?id=Grass001) from ambientCG, saved as grass
- [Snow 02](https://polyhaven.com/a/snow_02) from Poly Haven
- [Leafy Grass](https://polyhaven.com/a/leafy_grass) from Poly Haven
- [Aerial Ground Rock](https://polyhaven.com/a/aerial_ground_rock) from Poly Haven
- [Cobblestone Floor 05](https://polyhaven.com/a/cobblestone_floor_05) from Poly Haven
- [Rock Face 03](https://polyhaven.com/a/rock_face_03) from Poly Haven
- [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04) from Poly Haven

[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

# Battlefield artwork

The `field-*.webp` location images are original renders of the game's own terrain and miniatures. `tests/battlefield_art.py` composes each scene with procedural skies, ridges and colour grading. They contain no third-party pictures.

# Retro RTS artwork

The `retro-<battlefield>.webp` images are renders of the game's own retro mode. `retro-menu.webp`, `retro-faction-*.webp` and `retro-victory-*.webp` are reduced-palette versions of this project's existing menu and faction paintings. `tests/retro_art.py` makes both sets. The style is inspired by early 2000s strategy games. No sprites, logos or other assets from any of them are used.

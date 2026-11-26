# SINVERSE DOOMSDAY — 3D Artist & Blender Pipeline Specification

This guide defines exact scale, hierarchy, node naming, baking, and compression rules so Blender GLBs (`public/worlds/*.glb`) drop directly into the R3F procedural Hall (`components/world/HallOfTheLastProtocol.tsx`).

## 1. Units, Coordinate Space & Framing
- **Scale:** `1.0 Blender unit = 1.0 meter`.
- **Axes:** `+Y` Up, `-Z` Forward (camera starts around `[0, 2.7, 12.5]` looking down `-Z` toward `[0, 3.2, -12.5]`).
- **Camera feel:** `35–50 mm` architectural lens (`fov: 42`), wide establishing perspective, no extreme wide-angle fisheye.
- **Scale anchors:**
  - Floor width: `28 m × 36 m` (`Y = 0.0`).
  - Column height: `11.2 m`.
  - Lancet window arches: `7.6 m` tall starting at `Y = 1.4 m`.
  - Throne dais: centered at `[0, 0, -13.2]`.

## 2. Exact Scene Graph Node Names
Artists MUST preserve these object names so code hooks (emblem hover, god rays, floor reflector, portal highlights, and Null Engine shader overrides) bind without code rewrites:

| Node Name | Role & Code Binding | Notes |
|---|---|---|
| `HallOfTheLastProtocol` | Root scene group |Origin `[0,0,0]` |
| `Stepwell_Floor_Obsidian` | Floor plane (`Y = 0`) | Replaced with `MeshReflectorMaterial` on desktop Cinematic |
| `Stepwell_Inlay_Rings` | Concentric stepwell floor trim | Polished steel/gold inlays |
| `Sandstone_Column_Instanced` | Column prototype mesh | Single mesh geometry instanced at 10+ bays |
| `Jaali_Screen_Instanced` | Pierced sandstone jaali lattice | Single mesh geometry instanced along aisles |
| `Jharokha_Balcony_Left` / `_Right` | Upper corbelled balconies | Sandstone + steel parapet |
| `Lancet_Window_Bay_Left` / `_Center` / `_Right` | Tall pointed emerald glass bays | Glass + bevelled steel tracery + quatrefoils |
| `Throne_Pedestal` | Octagonal stepped obsidian dais | Centerpiece anchor at `[0, 0, -13.2]` |
| `Throne_Backrest_Empty` | Architectural empty throne | **Strictly empty seat — NO figure, mask, cloak, or armour** |
| `Emblem_Sinverse_S` | Floating official S emblem mount | Animated Y-hover + Y-sway at `[0, 4.9, -12.6]` |
| `Volumetric_GodRay_Cones` | Diagonal volumetric light cone UVs | Receives procedural noise/glitch shader |
| `Dust_Motes_System` | Particle anchor volume | Populated procedurally per tier (`500 / 1500 / 3000`) |

## 3. Materials, Lighting & Texture Baking
- **Emerald Stained Glass:** `MeshPhysicalMaterial`, `transmission: 0.9`, `thickness: 0.6`, `ior: 1.57`, `attenuationColor: #0E7A45`, `emissive: #1FB85A` (`0.15–0.4`).
- **Steel Trim:** `metalness: 1.0`, `roughness: 0.25`, brushed highlights picking up gold fill light (`#C7B484`).
- **Jodhpur Sandstone:** albedo `#9C6B45`, `roughness: 0.85`, normal-mapped, baked **Ambient Occlusion (`UV1`)** at `1024×1024` (mobile) / `2048×2048` (desktop).
- **Obsidian Floor:** `#030806`, `roughness: 0.15`, subtle specular normal detail.

## 4. Export, Compression & Manifest Workflow
1. Export clean binary `.glb` (`Apply Modifiers = ON`, `+Y Up`, Tangents included if normal maps exist).
2. Compress mesh data with `gltf-transform`:
   - `npx @gltf-transform/cli optimize input.glb public/worlds/hall-v2.glb --compress meshopt --texture-compress ktx2`
3. Enforce strict texture size caps: **<= 1024 px** (mobile variants) and **<= 2048 px** (desktop).
4. Register every new asset in `public/worlds/asset-manifest.json` (`id`, `source`, `licence`, `author`, `textureDims`, `lod`, `approvalStatus`, `fallback`).
5. Run `pnpm check:3d` to verify payloads remain within **<= 3 MB mobile** / **<= 6 MB desktop** initial budget and **<= 250 KB** for hero WebP posters.

## 5. Assets Requiring Dedicated 3D Artist Production (Backlog)
- Hero sculpt (`hall-of-last-protocol-v2.glb`): high-detail Mehrangarh/stepwell carvings + baked AO lightmaps (`LOD0` + `LOD1`).
- Six Zone Portal Archways (`portal-invention.glb`, `portal-ideas.glb`, `portal-gaming.glb`, `portal-machines.glb`, `portal-culture.glb`, `portal-fandom.glb`) planned for Prompt 6 chapters.

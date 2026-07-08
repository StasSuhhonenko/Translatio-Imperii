# map

Hex grid math and map generation. Axial coordinates, pointy-top hexes; all coordinate math
(neighbors, distance, range, pixel↔axial conversion) is isolated here and unit-tested (M2). Seeded map
generation draws terrain from `content` (M2). A\* pathfinding with per-terrain movement costs (M3).

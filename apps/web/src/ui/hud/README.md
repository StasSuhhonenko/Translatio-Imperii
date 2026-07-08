# ui/hud

Top-bar HUD: era indicator, turn, resources, end-turn control. DOM overlaid on the Pixi canvas, never
drawn inside Pixi (PLAN §6). Reads through the store's `localPlayerId`. Era indicator lands with M4.

import { Vector2 } from "./core.js";

// Screen -> 1152x648 game coordinates, also when CSS rotates the stage on portrait phones
export function stagePoint(el, clientX, clientY) {
	const r = el.getBoundingClientRect();
	const stage = document.getElementById("stage");
	const rotated = getComputedStyle(stage).getPropertyValue("--rotated").trim() === "1";
	const u = rotated ? (clientY - r.top) / Math.max(r.height, 1) : (clientX - r.left) / Math.max(r.width, 1);
	const v = rotated ? (r.right - clientX) / Math.max(r.width, 1) : (clientY - r.top) / Math.max(r.height, 1);
	return new Vector2(u * 1152.0, v * 648.0);
}

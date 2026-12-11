import { Color, PI, Rect2, TAU, Vector2, clamp, isValidIntString, lerp } from "./core.js";
import { Fighter } from "./fighter.js?v=0.13.17";
import { InputManager } from "./input_manager.js";
import { NetworkManager } from "./network_manager.js";
import { APP_VERSION, APP_VERSION_LABEL } from "./version.js?v=0.13.17";

const FONT_FAMILY = '"Segoe UI", system-ui, -apple-system, sans-serif';

// Celeste pixel-space head/scalp anchor per Madeline sprite key:
// [dx_from_center, dy_from_bottom, canvas_celeste_h, bangs_idx]
const MADELINE_POSE_ANCHORS = {
	idle: [0, -12, 16, 0],
	idle_0: [0, -12, 16, 0],
	idle_1: [0, -12, 16, 0],
	idle_2: [0, -11, 16, 1],
	idle_3: [0, -11, 16, 1],
	idle_4: [0, -11, 16, 1],
	idle_5: [0, -11, 16, 0],
	walk_0: [2, -12, 16, 0],
	walk_1: [2, -11, 16, 1],
	walk_2: [2, -13, 16, 1],
	walk_3: [2, -11, 16, 0],
	walk_4: [2, -11, 16, 1],
	walk_5: [1, -13, 16, 1],
	walking_1: [2, -12, 16, 0],
	walking_2: [2, -11, 16, 1],
	jump: [1, -13, 16, 1],
	fall: [0, -12, 16, 1],
	crouch: [-1, -8, 11, 0],
	punch: [2, -12, 16, 1],
	punch_up: [1, -13, 16, 1],
	punch_down: [-2, -8, 16, 2],
	kick: [1, -11, 16, 2],
	kick_up: [1, -13, 16, 2],
	kick_down: [0, -12, 16, 2],
	dash_0: [1, -11, 16, 2],
	dash_1: [2, -11, 16, 2],
	dash_2: [2, -11, 16, 2],
	dash_3: [2, -10, 16, 2],
	hit: [1, -10, 16, 2],
};

const MADELINE_HAIR_SCALES = [0.78, 0.56, 0.38];

// Pon -1 si la moto sale mirando al revés
const MOTO_MIRA = -1;

// Altura de cada pose respecto a la de quieto (fotos recortadas al borde).
const POSE_HEIGHTS = {
	FRAGA: { dash_kick: 1.0, dive_kick: 1.0 },
	NOAH: { punch: 1.0, punch_up: 1.06, punch_down: 1.0, kick: 1.0, kick_2: 0.8, kick_down: 0.8 },
};

export class Renderer2D {
	constructor(app) {
		this.app = app;
		this.ctx = null;
		this.dpr = 1;
		this._tintCanvas = null;
		this._tintCtx = null;
		this._hairTintCache = new Map();
		this._madelinePortraitCache = new Map();
		this._madelinePortraitDataUrl = null;
		this._portraitUrlCache = new Map();
		this._madelineHair = new Map();
		this._madelineTrails = new Map();
	}

	getPortraitUrl(c_name) {
		const key = String(c_name || "").toUpperCase();
		if (!key) return null;
		if (key === "MADELINE") {
			if (this._madelinePortraitDataUrl) return this._madelinePortraitDataUrl;
			const bodyTex = this.app._get_sprite("res://sprites/madeline/madeline_idle.png");
			const bangsTex = this.app._get_sprite("res://sprites/madeline/madeline_bangs_0.png");
			const hairTex = this.app._get_sprite("res://sprites/madeline/madeline_hair.png");
			if (this._texReady(bodyTex) && this._texReady(bangsTex) && this._texReady(hairTex)) {
				const composed = this._composeMadelinePortraitCanvas(bodyTex, "red");
				if (composed && typeof composed.toDataURL === "function") {
					this._madelinePortraitDataUrl = composed.toDataURL();
					return this._madelinePortraitDataUrl;
				}
			}
			return this.app._get_sprite_url("res://sprites/madeline/madeline_idle.png");
		}
		if (this._portraitUrlCache.has(key)) return this._portraitUrlCache.get(key);
		const lower = key.toLowerCase();
		const url = this.app._get_sprite_url(`res://sprites/${lower}/${lower}_portrait.png`)
			|| this.app._get_sprite_url(`res://sprites/${lower}/${lower}_idle.png`);
		this._portraitUrlCache.set(key, url);
		return url;
	}

	_nowMs() {
		return typeof performance !== "undefined" ? performance.now() : Date.now();
	}

	_applyTransform(pos, rot, sc) {
		const ctx = this.ctx;
		const a = this.app;
		if (a.world_mode) {
			ctx.setTransform(
				a.cam_zoom * this.dpr, 0,
				0, a.cam_zoom * this.dpr,
				(a.W * 0.5 - a.cam_center.x * a.cam_zoom) * this.dpr,
				(a.H * 0.5 - a.cam_center.y * a.cam_zoom) * this.dpr
			);
		} else {
			ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		}
		ctx.translate(pos.x, pos.y);
		if (rot !== 0) ctx.rotate(rot);
		if (sc.x !== 1 || sc.y !== 1) ctx.scale(sc.x, sc.y);
	}

	_resetTransform() {
		const ctx = this.ctx;
		const a = this.app;
		if (a.world_mode) {
			ctx.setTransform(
				a.cam_zoom * this.dpr, 0,
				0, a.cam_zoom * this.dpr,
				(a.W * 0.5 - a.cam_center.x * a.cam_zoom) * this.dpr,
				(a.H * 0.5 - a.cam_center.y * a.cam_zoom) * this.dpr
			);
		} else {
			ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
		}
	}

	_drawRect(r, col, filled = true, lineWidth = 1.0) {
		const ctx = this.ctx;
		if (filled) {
			ctx.fillStyle = col.toCss();
			ctx.fillRect(r.position.x, r.position.y, r.size.x, r.size.y);
		} else {
			ctx.strokeStyle = col.toCss();
			ctx.lineWidth = lineWidth;
			ctx.strokeRect(r.position.x, r.position.y, r.size.x, r.size.y);
		}
	}

	_drawLine(p1, p2, col, width = 1.0, rounded = false) {
		const ctx = this.ctx;
		ctx.beginPath();
		ctx.moveTo(p1.x, p1.y);
		ctx.lineTo(p2.x, p2.y);
		ctx.strokeStyle = col.toCss();
		ctx.lineWidth = width;
		ctx.lineCap = rounded ? "round" : "butt";
		ctx.stroke();
	}

	_drawCircle(center, r, col) {
		const ctx = this.ctx;
		ctx.beginPath();
		ctx.arc(center.x, center.y, Math.max(0.1, r), 0, TAU);
		ctx.fillStyle = col.toCss();
		ctx.fill();
	}

	_drawArc(center, r, startAngle, endAngle, col, width = 1.0) {
		const ctx = this.ctx;
		ctx.beginPath();
		ctx.arc(center.x, center.y, Math.max(0.1, r), startAngle, endAngle);
		ctx.strokeStyle = col.toCss();
		ctx.lineWidth = width;
		ctx.lineCap = "round";
		ctx.stroke();
	}

	_drawPolygon(pts, col) {
		if (!pts || pts.length < 3) return;
		const ctx = this.ctx;
		ctx.beginPath();
		ctx.moveTo(pts[0].x, pts[0].y);
		for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
		ctx.closePath();
		ctx.fillStyle = col.toCss();
		ctx.fill();
	}

	_drawPolyline(pts, col, width = 1.0) {
		if (!pts || pts.length < 2) return;
		const ctx = this.ctx;
		ctx.beginPath();
		ctx.moveTo(pts[0].x, pts[0].y);
		for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
		ctx.strokeStyle = col.toCss();
		ctx.lineWidth = width;
		ctx.lineJoin = "round";
		ctx.stroke();
	}

	_drawString(pos, str, align = "left", width = 0, size = 16, col = Color.WHITE) {
		const ctx = this.ctx;
		ctx.font = `700 ${size}px ${FONT_FAMILY}`;
		ctx.fillStyle = col.toCss();
		ctx.textBaseline = "alphabetic";
		let tx = pos.x;
		if (align === "center") {
			ctx.textAlign = "center";
			tx = pos.x + width * 0.5;
		} else if (align === "right") {
			ctx.textAlign = "right";
			tx = pos.x + width;
		} else {
			ctx.textAlign = "left";
		}
		ctx.fillText(String(str), tx, pos.y);
	}

	_text(s, y, size, col = Color.WHITE, x = 0.0, w = this.app.W) {
		this._drawString(new Vector2(x, y), s, "center", w, size, col);
	}

	_stext(s, y, size, col = Color.WHITE, x = 0.0, w = this.app.W) {
		const was = this.app.world_mode;
		this.app.world_mode = false;
		this._resetTransform();
		this._text(s, y, size, col, x, w);
		this.app.world_mode = was;
		this._resetTransform();
	}

	_texReady(tex) {
		if (!tex) return false;
		if (typeof tex.naturalWidth === "number") return Boolean(tex.complete) && tex.naturalWidth > 0;
		return (tex.width | 0) > 0 && (tex.height | 0) > 0;
	}

	_texW(tex) {
		return tex ? (tex.naturalWidth || tex.width || 0) : 0;
	}

	_texH(tex) {
		return tex ? (tex.naturalHeight || tex.height || 0) : 0;
	}

	_getMadelineHairColor(hairMode, isHit = false) {
		if (isHit) return "#ff6666";
		if (hairMode === "pink") return "#ff6def";
		if (hairMode === "cyan") return "#44b7ff";
		return "#ac3232";
	}

	_getTintedHairPart(img, hexColor) {
		if (!this._texReady(img) || typeof document === "undefined") return img;
		const src = img.src || "";
		const key = `${src}|${hexColor}`;
		if (this._hairTintCache.has(key)) return this._hairTintCache.get(key);
		const w = this._texW(img);
		const h = this._texH(img);
		const c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		const cx = c.getContext("2d");
		cx.imageSmoothingEnabled = false;
		cx.drawImage(img, 0, 0, w, h);
		const id = cx.getImageData(0, 0, w, h);
		const d = id.data;
		const cr = parseInt(hexColor.slice(1, 3), 16) / 255;
		const cg = parseInt(hexColor.slice(3, 5), 16) / 255;
		const cb = parseInt(hexColor.slice(5, 7), 16) / 255;
		for (let i = 0; i < d.length; i += 4) {
			if (d[i + 3] === 0) continue;
			d[i] = Math.round(d[i] * cr);
			d[i + 1] = Math.round(d[i + 1] * cg);
			d[i + 2] = Math.round(d[i + 2] * cb);
		}
		cx.putImageData(id, 0, 0);
		if (src) this._hairTintCache.set(key, c);
		return c;
	}

	_composeMadelinePortraitCanvas(bodyTex, hairMode = "red") {
		if (!this._texReady(bodyTex) || typeof document === "undefined") return bodyTex;
		const bangsTex = this.app._get_sprite("res://sprites/madeline/madeline_bangs_0.png");
		const hairTex = this.app._get_sprite("res://sprites/madeline/madeline_hair.png");
		if (!this._texReady(bangsTex) || !this._texReady(hairTex)) return bodyTex;

		const key = `${bodyTex.src || "m"}|${hairMode}`;
		if (this._madelinePortraitCache.has(key)) return this._madelinePortraitCache.get(key);

		const w = this._texW(bodyTex);
		const h = this._texH(bodyTex);
		const pxScale = w / 24.0;
		const c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		const cx = c.getContext("2d");
		cx.imageSmoothingEnabled = false;

		const fillHex = this._getMadelineHairColor(hairMode, false);
		const outlineHex = "#040000";
		const hx = 12;
		const hy = 4;
		const nodes = [
			[hx - 2.5, hy + 0.8],
			[hx - 4.5, hy + 1.8],
			[hx - 6.5, hy + 3.0],
		];

		const parts = [];
		const bw = (this._texW(bangsTex) / 16.0) * pxScale;
		const bh = (this._texH(bangsTex) / 16.0) * pxScale;
		parts.push({ img: bangsTex, x: (hx - 4) * pxScale, y: (hy - 3) * pxScale, w: bw, h: bh });
		for (let i = 0; i < nodes.length; i++) {
			const sc = MADELINE_HAIR_SCALES[i];
			const celSz = Math.max(3, Math.round(6 * sc));
			const sz = celSz * pxScale;
			parts.push({
				img: hairTex,
				x: nodes[i][0] * pxScale - sz * 0.5,
				y: nodes[i][1] * pxScale - sz * 0.5,
				w: sz,
				h: sz,
			});
		}

		for (const p of parts) {
			const blk = this._getTintedHairPart(p.img, outlineHex);
			for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
				cx.drawImage(blk, p.x + ox * pxScale, p.y + oy * pxScale, p.w, p.h);
			}
		}
		for (const p of parts) {
			const fill = this._getTintedHairPart(p.img, fillHex);
			cx.drawImage(fill, p.x, p.y, p.w, p.h);
		}
		cx.drawImage(bodyTex, 0, 0, w, h);

		if (bodyTex.src) this._madelinePortraitCache.set(key, c);
		return c;
	}

	_drawMadelineStaticHair(origin, d, w, h, poseKey, hairMode, isHit = false, rot = 0.0, squash = 1.0) {
		const anchor = MADELINE_POSE_ANCHORS[poseKey] || MADELINE_POSE_ANCHORS.idle;
		const bangsIdx = anchor[3] ?? 0;
		const bangsTex = this.app._get_sprite(`res://sprites/madeline/madeline_bangs_${bangsIdx}.png`)
			|| this.app._get_sprite("res://sprites/madeline/madeline_bangs_0.png");
		const hairTex = this.app._get_sprite("res://sprites/madeline/madeline_hair.png");
		if (!this._texReady(bangsTex) || !this._texReady(hairTex)) return;

		const pxScale = w / 24.0;
		const fillHex = this._getMadelineHairColor(hairMode, isHit);
		const outlineHex = "#040000";
		const bangsBlk = this._getTintedHairPart(bangsTex, outlineHex);
		const bangsFill = this._getTintedHairPart(bangsTex, fillHex);
		const hairBlk = this._getTintedHairPart(hairTex, outlineHex);
		const hairFill = this._getTintedHairPart(hairTex, fillHex);

		const headLocalX = anchor[0] * pxScale;
		const headLocalY = anchor[1] * pxScale;
		const bw = (this._texW(bangsTex) / 16.0) * pxScale;
		const bh = (this._texH(bangsTex) / 16.0) * pxScale;

		const segLocal = [
			[headLocalX - 2.5 * pxScale, headLocalY + 0.8 * pxScale],
			[headLocalX - 4.5 * pxScale, headLocalY + 1.8 * pxScale],
			[headLocalX - 6.5 * pxScale, headLocalY + 3.0 * pxScale],
		];

		this._applyTransform(origin, rot, new Vector2(d, squash));
		this.ctx.imageSmoothingEnabled = false;
		// Pass 1: 1-Celeste-px black outline
		for (let i = MADELINE_HAIR_SCALES.length - 1; i >= 0; i--) {
			const sz = Math.max(3, Math.round(6 * MADELINE_HAIR_SCALES[i])) * pxScale;
			const sx = segLocal[i][0] - sz * 0.5;
			const sy = segLocal[i][1] - sz * 0.5;
			for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
				this.ctx.drawImage(hairBlk, sx + ox * pxScale, sy + oy * pxScale, sz, sz);
			}
		}
		const bx = headLocalX - 4.0 * pxScale;
		const by = headLocalY - 3.0 * pxScale;
		for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
			this.ctx.drawImage(bangsBlk, bx + ox * pxScale, by + oy * pxScale, bw, bh);
		}
		// Pass 2: colored hair fill
		for (let i = MADELINE_HAIR_SCALES.length - 1; i >= 0; i--) {
			const sz = Math.max(3, Math.round(6 * MADELINE_HAIR_SCALES[i])) * pxScale;
			const sx = segLocal[i][0] - sz * 0.5;
			const sy = segLocal[i][1] - sz * 0.5;
			this.ctx.drawImage(hairFill, sx, sy, sz, sz);
		}
		this.ctx.drawImage(bangsFill, bx, by, bw, bh);
		this._resetTransform();
	}

	_updateAndDrawMadelineHair(f, poseKey, origin, rot, d, squash, w, rect, hairMode, isHit) {
		const anchor = MADELINE_POSE_ANCHORS[poseKey] || MADELINE_POSE_ANCHORS.idle;
		const bangsIdx = anchor[3] ?? 0;
		const bangsTex = this.app._get_sprite(`res://sprites/madeline/madeline_bangs_${bangsIdx}.png`)
			|| this.app._get_sprite("res://sprites/madeline/madeline_bangs_0.png");
		const hairTex = this.app._get_sprite("res://sprites/madeline/madeline_hair.png");
		if (!this._texReady(bangsTex) || !this._texReady(hairTex)) return null;

		const pxScale = w / 24.0;
		const localHeadX = anchor[0] * pxScale;
		const localHeadY = (rect.position.y + rect.size.y) + anchor[1] * pxScale;
		const cosR = Math.cos(rot);
		const sinR = Math.sin(rot);
		const sx = localHeadX * d;
		const sy = localHeadY * squash;
		const headWorld = new Vector2(
			origin.x + sx * cosR - sy * sinR,
			origin.y + sx * sinR + sy * cosR
		);

		const now = this._nowMs();
		let state = this._madelineHair.get(f);
		if (!state) {
			state = { nodes: [], initialized: false, lastMs: now, world: this.app.world_mode };
			this._madelineHair.set(f, state);
		}

		const dtSec = clamp((now - state.lastMs) * 0.001, 0.001, 0.05);
		state.lastMs = now;
		const step = clamp(dtSec * 60.0, 0.25, 2.5);

		const world = Boolean(this.app.world_mode);
		if (!state.initialized || state.world !== world || state.nodes.length !== MADELINE_HAIR_SCALES.length + 1 || state.nodes[0].distanceTo(headWorld) > 160.0) {
			state.nodes = [];
			for (let i = 0; i <= MADELINE_HAIR_SCALES.length; i++) {
				state.nodes.push(new Vector2(
					headWorld.x - d * i * 1.7 * pxScale,
					headWorld.y + i * 0.7 * pxScale
				));
			}
			state.initialized = true;
			state.world = world;
		} else {
			state.nodes[0] = headWorld.clone();
			const isDashing = f.state === Fighter.St.KICK && f.frame <= 14;
			const followK = 1.0 - Math.pow(isDashing ? 0.48 : 0.64, step);
			const waveTime = now * 0.0085;
			const segMaxDist = 1.9 * pxScale;

			for (let i = 1; i <= MADELINE_HAIR_SCALES.length; i++) {
				const prev = state.nodes[i - 1];
				let pullX = -d * 1.6 * pxScale - clamp(f.vx * (pxScale / 7.5), -2.0 * pxScale, 2.0 * pxScale);
				let pullY = 0.7 * pxScale - clamp(f.vy * 0.65 * (pxScale / 7.5), -2.0 * pxScale, 2.0 * pxScale) + Math.sin(waveTime + i * 0.9) * (0.18 * pxScale);
				if (isDashing) {
					pullX = -f.dash_dir_x * 2.0 * pxScale;
					pullY = -f.dash_dir_y * 2.0 * pxScale + 0.5 * pxScale;
				}
				const targetX = prev.x + pullX;
				const targetY = prev.y + pullY;
				let nx = lerp(state.nodes[i].x, targetX, followK);
				let ny = lerp(state.nodes[i].y, targetY, followK);

				const dx = nx - prev.x;
				const dy = ny - prev.y;
				const dist = Math.hypot(dx, dy);
				if (dist > segMaxDist && dist > 0.001) {
					const inv = segMaxDist / dist;
					nx = prev.x + dx * inv;
					ny = prev.y + dy * inv;
				}
				state.nodes[i].x = nx;
				state.nodes[i].y = ny;
			}
		}

		const fillHex = this._getMadelineHairColor(hairMode, isHit);
		const outlineHex = "#040000";
		const bangsBlk = this._getTintedHairPart(bangsTex, outlineHex);
		const bangsFill = this._getTintedHairPart(bangsTex, fillHex);
		const hairBlk = this._getTintedHairPart(hairTex, outlineHex);
		const hairFill = this._getTintedHairPart(hairTex, fillHex);

		const bw = (this._texW(bangsTex) / 16.0) * pxScale;
		const bh = (this._texH(bangsTex) / 16.0) * pxScale;
		const bx = -4.0 * pxScale;
		const by = -3.0 * pxScale;

		// Pass 1: unified 1-Celeste-px black outline behind all hair nodes & bangs
		this._resetTransform();
		this.ctx.imageSmoothingEnabled = false;
		for (let i = MADELINE_HAIR_SCALES.length; i >= 1; i--) {
			const sz = Math.max(3, Math.round(6 * MADELINE_HAIR_SCALES[i - 1])) * pxScale;
			const nx = state.nodes[i].x - sz * 0.5;
			const ny = state.nodes[i].y - sz * 0.5;
			for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
				this.ctx.drawImage(hairBlk, nx + ox * pxScale, ny + oy * pxScale, sz, sz);
			}
		}
		this._applyTransform(state.nodes[0], rot, new Vector2(d, squash));
		this.ctx.imageSmoothingEnabled = false;
		for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
			this.ctx.drawImage(bangsBlk, bx + ox * pxScale, by + oy * pxScale, bw, bh);
		}

		// Pass 2: colored hair fill
		this._resetTransform();
		this.ctx.imageSmoothingEnabled = false;
		for (let i = MADELINE_HAIR_SCALES.length; i >= 1; i--) {
			const sz = Math.max(3, Math.round(6 * MADELINE_HAIR_SCALES[i - 1])) * pxScale;
			const nx = state.nodes[i].x - sz * 0.5;
			const ny = state.nodes[i].y - sz * 0.5;
			this.ctx.drawImage(hairFill, nx, ny, sz, sz);
		}
		this._applyTransform(state.nodes[0], rot, new Vector2(d, squash));
		this.ctx.imageSmoothingEnabled = false;
		this.ctx.drawImage(bangsFill, bx, by, bw, bh);
		this._resetTransform();

		return {
			nodes: state.nodes.map((p) => p.clone()),
			bangsTex,
			hairTex,
			pxScale,
			rot,
			d,
			squash,
			bw,
			bh,
			bx,
			by,
		};
	}

	_drawTextureRect(img, rect, modColor = Color.WHITE, pixelated = false) {
		if (!this._texReady(img)) return;
		const ctx = this.ctx;
		const hasAlpha = modColor.a < 0.999;
		const isRedTint = modColor.r > 0.9 && modColor.g < 0.5 && modColor.b < 0.5;
		const cSpread = Math.max(modColor.r, modColor.g, modColor.b) - Math.min(modColor.r, modColor.g, modColor.b);
		const isGhostTint = !isRedTint && (modColor.r < 0.8 || modColor.g < 0.8 || modColor.b < 0.8) && (cSpread > 0.15 || modColor.r < 0.5);
		ctx.save();
		if (pixelated) ctx.imageSmoothingEnabled = false;
		if (hasAlpha) ctx.globalAlpha = clamp(modColor.a, 0, 1);
		if ((isRedTint || isGhostTint) && typeof document !== "undefined") {
			if (!this._tintCanvas) {
				this._tintCanvas = document.createElement("canvas");
				this._tintCtx = this._tintCanvas.getContext("2d");
			}
			const tw = Math.max(1, Math.min(512, Math.ceil(Math.abs(rect.size.x) * 2)));
			const th = Math.max(1, Math.min(512, Math.ceil(Math.abs(rect.size.y) * 2)));
			if (this._tintCanvas.width !== tw || this._tintCanvas.height !== th) {
				this._tintCanvas.width = tw;
				this._tintCanvas.height = th;
			}
			const tctx = this._tintCtx;
			tctx.globalCompositeOperation = "source-over";
			tctx.imageSmoothingEnabled = !pixelated;
			tctx.clearRect(0, 0, tw, th);
			tctx.drawImage(img, 0, 0, tw, th);
			tctx.globalCompositeOperation = "source-atop";
			if (isRedTint) {
				tctx.fillStyle = "rgba(255, 45, 45, 0.52)";
			} else {
				const rr = Math.round(clamp(modColor.r, 0, 1) * 255);
				const gg = Math.round(clamp(modColor.g, 0, 1) * 255);
				const bb = Math.round(clamp(modColor.b, 0, 1) * 255);
				tctx.fillStyle = `rgba(${rr}, ${gg}, ${bb}, 0.72)`;
			}
			tctx.fillRect(0, 0, tw, th);
			ctx.drawImage(this._tintCanvas, rect.position.x, rect.position.y, rect.size.x, rect.size.y);
		} else {
			ctx.drawImage(img, rect.position.x, rect.position.y, rect.size.x, rect.size.y);
		}
		ctx.restore();
	}

	render(ctx, dpr) {
		this.ctx = ctx;
		this.dpr = dpr;
		const a = this.app;

		a.world_mode = false;
		this._resetTransform();
		ctx.clearRect(0, 0, a.W, a.H);

		switch (a.page) {
			case a.Page.FIGHT:
			case a.Page.PAUSE:
				this._draw_fight();
				break;
			case a.Page.OPTIONS:
				if (a.previous_page === a.Page.PAUSE || a.previous_page === a.Page.FIGHT) {
					this._draw_fight();
				}
				break;
			default:
				break;
		}
	}

	_draw_glass_panel(r, border_color = new Color(0.3, 0.4, 0.6, 0.5), bg_color = new Color(0.06, 0.05, 0.12, 0.9), brackets = true) {
		this._drawRect(r, bg_color, true);
		this._drawLine(new Vector2(r.position.x + 2.0, r.position.y + 1.0), new Vector2(r.position.x + r.size.x - 2.0, r.position.y + 1.0), new Color(1, 1, 1, 0.22), 1.0);
		this._drawRect(r, border_color, false, 1.5);
		if (brackets) {
			const bl = 10.0;
			const c = border_color.withAlpha(1.0);
			const rx = r.position.x, ry = r.position.y, rw = r.size.x, rh = r.size.y;
			this._drawLine(new Vector2(rx, ry), new Vector2(rx + bl, ry), c, 2.5);
			this._drawLine(new Vector2(rx, ry), new Vector2(rx, ry + bl), c, 2.5);
			this._drawLine(new Vector2(rx + rw - bl, ry), new Vector2(rx + rw, ry), c, 2.5);
			this._drawLine(new Vector2(rx + rw, ry), new Vector2(rx + rw, ry + bl), c, 2.5);
			this._drawLine(new Vector2(rx, ry + rh - bl), new Vector2(rx, ry + rh), c, 2.5);
			this._drawLine(new Vector2(rx, ry + rh), new Vector2(rx + bl, ry + rh), c, 2.5);
			this._drawLine(new Vector2(rx + rw - bl, ry + rh), new Vector2(rx + rw, ry + rh), c, 2.5);
			this._drawLine(new Vector2(rx + rw, ry + rh - bl), new Vector2(rx + rw, ry + rh), c, 2.5);
		}
	}

	_draw_badge(r, text, text_col, bg_col, border_col = Color.TRANSPARENT, font_size = 14) {
		this._drawRect(r, bg_col, true);
		if (border_col.a > 0) this._drawRect(r, border_col, false, 1.0);
		this._drawString(new Vector2(r.position.x, r.position.y + r.size.y * 0.72), text, "center", r.size.x, font_size, text_col);
	}

	_draw_smash_pip_meter(pos, label, pips, max_pips, val_str, col, w = 230.0) {
		this._drawString(new Vector2(pos.x, pos.y + 11.0), label, "left", 72.0, 11, new Color(0.88, 0.9, 0.96));
		const pip_start_x = pos.x + 74.0;
		const pip_w = 9.0;
		const pip_h = 10.0;
		const gap = 2.5;
		for (let p = 0; p < max_pips; p++) {
			const px = pip_start_x + p * (pip_w + gap);
			const pr = new Rect2(px, pos.y + 2.0, pip_w, pip_h);
			if (p < pips) {
				this._drawRect(pr, col, true);
				this._drawLine(new Vector2(px, pos.y + 2.0), new Vector2(px + pip_w, pos.y + 2.0), new Color(1, 1, 1, 0.6), 1.0);
			} else {
				this._drawRect(pr, new Color(1, 1, 1, 0.08), true);
				this._drawRect(pr, new Color(1, 1, 1, 0.2), false, 1.0);
			}
		}
		this._drawString(new Vector2(pos.x + w - 42.0, pos.y + 11.0), val_str, "right", 42.0, 10, col);
	}

	_draw_portrait(c_name, c_col, target_r, flip = false, mod_color = Color.WHITE) {
		if (isValidIntString(c_name)) {
			const fs = Math.floor(clamp(target_r.size.y * 0.7, 14.0, 90.0));
			this._drawString(
				new Vector2(target_r.position.x, target_r.position.y + target_r.size.y * 0.5 + fs * 0.35),
				c_name, "center", target_r.size.x, fs, new Color(0.6, 0.6, 0.66, 0.85)
			);
			return;
		}
		const char_file = c_name.toLowerCase();
		let tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_portrait.png`);
		if (!tex) tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_idle.png`);
		if (tex) {
			if (char_file === "madeline") {
				tex = this._composeMadelinePortraitCanvas(tex, "red");
			}
			const img_w = this._texW(tex);
			const img_h = this._texH(tex);
			const sc = Math.min(target_r.size.x / img_w, target_r.size.y / img_h);
			const dw = img_w * sc;
			const dh = img_h * sc;
			const pos = new Vector2(target_r.position.x + (target_r.size.x - dw) * 0.5, target_r.position.y + (target_r.size.y - dh) * 0.5);
			this._applyTransform(pos.add(new Vector2(dw * 0.5, dh * 0.5)), 0.0, new Vector2(flip ? -1.0 : 1.0, 1.0));
			this._drawTextureRect(tex, new Rect2(-dw * 0.5, -dh * 0.5, dw, dh), mod_color, c_name.toUpperCase() === "MADELINE");
			this._resetTransform();
		} else {
			const cx = target_r.position.x + target_r.size.x * 0.5;
			const cy = target_r.position.y + target_r.size.y * 0.5;
			this._drawCircle(new Vector2(cx, cy - 20.0), 30.0, c_col);
			this._drawCircle(new Vector2(cx, cy - 20.0), 24.0, Color.BLACK);
			this._drawCircle(new Vector2(cx, cy - 20.0), 20.0, c_col);
		}
	}

	_draw_smash_card(idx, is_left, ready) {
		const a = this.app;
		const card_x = is_left ? 18.0 : 586.0;
		const card_y = 295.0;
		const card_w = 548.0;
		const card_h = 315.0;
		const card_r = new Rect2(card_x, card_y, card_w, card_h);

		const p_col = is_left ? Color.fromHex("00e5ff") : Color.fromHex("ff4d6d");
		const c_data = a.chars[idx];
		const c_name = c_data.name;
		const c_col = c_data.color;
		const stats = Fighter.get_display_stats(c_name);

		const border_col = ready ? Color.fromHex("ffd166") : p_col;
		this._draw_glass_panel(card_r, border_col, new Color(0.05, 0.04, 0.11, 0.94), true);

		for (let s = 0; s < 5; s++) {
			const sx = card_x + 50.0 + s * 90.0;
			this._drawLine(new Vector2(sx, card_y), new Vector2(sx - 40.0, card_y + card_h), c_col.withAlpha(0.05), 18.0);
		}

		const port_cx = card_x + (is_left ? 100.0 : card_w - 100.0);
		const port_cy = card_y + 150.0;
		this._drawCircle(new Vector2(port_cx, port_cy), 80.0, c_col.withAlpha(0.18));

		const now = this._nowMs();
		const bob = Math.sin(now * 0.005) * 4.0;
		const port_r = new Rect2(card_x + (is_left ? 15.0 : card_w - 200.0), card_y + 35.0 + bob, 185.0, 230.0);
		this._draw_portrait(c_name, c_col, port_r, !is_left, ready ? Color.WHITE : new Color(1, 1, 1, 0.88));

		const info_x = card_x + (is_left ? 210.0 : 20.0);
		const info_w = 318.0;

		let tag_str = is_left ? "JUGADOR 1" : (a.vs_bot ? "CPU (BOT)" : "JUGADOR 2");
		if (NetworkManager.is_online && !is_left) tag_str = "JUGADOR 2 (ONLINE)";
		this._draw_badge(new Rect2(info_x, card_y + 14.0, 95.0, 22.0), tag_str, Color.BLACK, p_col, Color.TRANSPARENT, 11);

		if (!is_left && a.vs_bot && !NetworkManager.is_online) {
			const diff_name = a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty];
			const diff_col = a.CPU_DIFFICULTY_COLORS[a.cpu_difficulty];
			this._draw_badge(new Rect2(info_x + 102.0, card_y + 14.0, info_w - 102.0, 22.0), `NIVEL: ◄ ${diff_name} ►`, Color.BLACK, diff_col, Color.WHITE, 11);
		} else {
			const status_text = ready ? "★ ¡LISTO PARA COMBATIR! ★" : "SELECCIONANDO...";
			const status_col = ready ? Color.fromHex("2ecc71") : new Color(1, 1, 1, 0.6);
			this._drawString(new Vector2(info_x + 105.0, card_y + 29.0), status_text, "left", info_w - 105.0, 11, status_col);
		}

		const name_banner_r = new Rect2(info_x, card_y + 42.0, info_w, 38.0);
		this._drawRect(name_banner_r, c_col.withAlpha(0.25), true);
		this._drawRect(name_banner_r, c_col, false, 1.5);
		this._drawRect(new Rect2(info_x, card_y + 42.0, 6.0, 38.0), c_col, true);
		this._drawString(new Vector2(info_x + 16.0, card_y + 69.0), Fighter.display_name(c_name), "left", info_w - 30.0, 26, Color.WHITE);

		const my = card_y + 96.0;
		this._draw_smash_pip_meter(new Vector2(info_x, my), "PESO", stats.weight_pips, 10, stats.weight.toFixed(2), Color.fromHex("ff4d6d"), info_w);
		this._draw_smash_pip_meter(new Vector2(info_x, my + 22.0), "VELOCIDAD", stats.spd_pips, 10, stats.spd.toFixed(1), Color.fromHex("ffd166"), info_w);
		this._draw_smash_pip_meter(new Vector2(info_x, my + 44.0), "ALCANCE", stats.reach_pips, 10, `${Math.round(stats.reach)} px`, Color.fromHex("4cc9f0"), info_w);
		this._draw_smash_pip_meter(new Vector2(info_x, my + 66.0), "SALTO", stats.jump_pips, 10, stats.jump.toFixed(0), Color.fromHex("9b5de5"), info_w);
		this._draw_smash_pip_meter(new Vector2(info_x, my + 88.0), "FUERZA", stats.power_pips, 10, `${stats.power} dmg`, Color.fromHex("ff8c42"), info_w);

		const prompt_r = new Rect2(card_x + 10.0, card_y + card_h - 36.0, card_w - 20.0, 26.0);
		const pulse = 0.5 + 0.5 * Math.sin(now * 0.01);
		if (ready) {
			this._drawRect(prompt_r, Color.fromHex("2ecc71", 0.3 + 0.15 * pulse), true);
			this._drawRect(prompt_r, Color.fromHex("2ecc71"), false, 1.5);
			this._text("¡LUCHADOR CONFIRMADO!", prompt_r.position.y + 18.0, 13, Color.fromHex("ffd166"), prompt_r.position.x, prompt_r.size.x);
		} else {
			this._drawRect(prompt_r, new Color(0, 0, 0, 0.4), true);
			this._drawRect(prompt_r, p_col.withAlpha(0.5), false, 1.0);
			const btn_label = is_left
				? "PULSA [ J / ESPACIO / BOTÓN A ] PARA FIJAR"
				: (!a.vs_bot ? "PULSA [ ENTER / NUMPAD 1 / BOTÓN A ] PARA FIJAR" : "FLECHAS: PERSONAJE  |  [C / TAB / LB / RB]: DIFICULTAD");
			this._text(btn_label, prompt_r.position.y + 18.0, 12, new Color(1, 1, 1, 0.8), prompt_r.position.x, prompt_r.size.x);
		}
	}

	_draw_stage() {
		const a = this.app;
		const bg_tex = a._get_bg_texture(a.stages[a.stage_idx].image);
		if (bg_tex) {
			this._drawTextureRect(bg_tex, new Rect2(0, 0, a.W, a.H));
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.02, 0.02, 0.06, 0.18), true);
		} else {
			this._drawRect(new Rect2(0, 0, a.W, a.H), Color.fromHex("100e1c"), true);
		}
	}

	_draw_world_stage() {
		const a = this.app;
		const st = a.stages[a.stage_idx];
		const c = st.color;
		const ww = Fighter.WORLD_W;
		const wh = Fighter.WORLD_H;
		const bg = a._get_bg_texture(st.image);

		if (bg) {
			this._drawTextureRect(bg, new Rect2(0, 0, ww, wh));
			this._drawRect(new Rect2(0, 0, ww, wh), new Color(0.02, 0.02, 0.06, 0.22), true);
		} else {
			this._drawRect(new Rect2(0, 0, ww, wh), Color.fromHex("100e1c"), true);
		}

		const abyss_r = new Rect2(0, 720.0, ww, wh - 720.0);
		this._drawRect(abyss_r, new Color(0.03, 0.02, 0.07, 0.65), true);
		this._drawLine(new Vector2(0, 720.0), new Vector2(ww, 720.0), Color.fromHex("e63946", 0.3), 3.0);

		const plats = (a.active_platforms && a.active_platforms.length > 0) ? a.active_platforms : st.platforms;
		const main_r = plats[0] || st.main_stage;
		const island_bottom = main_r.position.y + 110.0;
		const island_pts = [
			new Vector2(main_r.position.x, main_r.position.y + main_r.size.y),
			new Vector2(main_r.position.x + 120.0, island_bottom),
			new Vector2(main_r.end.x - 120.0, island_bottom),
			new Vector2(main_r.end.x, main_r.position.y + main_r.size.y),
		];
		this._drawPolygon(island_pts, new Color(0.08, 0.07, 0.14, 0.95));
		this._drawPolyline([...island_pts, island_pts[0]], c.withAlpha(0.5), 2.0);

		this._drawRect(main_r, new Color(0.12, 0.11, 0.2, 0.98), true);
		this._drawRect(new Rect2(main_r.position.x, main_r.position.y, main_r.size.x, 6.0), c, true);
		this._drawRect(main_r, Color.fromHex("ffd166", 0.8), false, 2.0);

		if (st.wind && Math.abs(a.stage_wind) > 0.05) {
			const windNorm = clamp(Math.abs(a.stage_wind) / Number(st.wind.amp ?? 0.65), 0.0, 1.0);
			const dir = a.stage_wind >= 0 ? 1 : -1;
			const wCol = c.withAlpha(0.14 + 0.24 * windNorm);
			const tick = a.stage_tick || 0;
			for (let wi = 0; wi < 10; wi++) {
				const wy = 210.0 + wi * 38.0 + Math.sin(tick * 0.04 + wi) * 8.0;
				const span = 75.0 + (wi % 3) * 35.0;
				const rawX = ((wi * 197.0) + tick * (dir * (7.0 + windNorm * 9.0))) % (ww + 200.0);
				const wx = rawX < -100.0 ? rawX + ww + 200.0 : rawX - 100.0;
				this._drawLine(new Vector2(wx, wy), new Vector2(wx + span * dir, wy), wCol, 2.0);
			}
		}

		for (let i = 1; i < plats.length; i++) {
			const r = plats[i];
			const mv = r._move;
			if (mv) {
				if (mv.axis === "x") {
					const trackL = (r._baseX ?? r.position.x) - mv.amp;
					const trackR = (r._baseX ?? r.position.x) + r.size.x + mv.amp;
					const ty = r.position.y + r.size.y * 0.5;
					this._drawLine(new Vector2(trackL, ty), new Vector2(trackR, ty), c.withAlpha(0.28), 2.0);
					if (mv.style === "train") {
						for (let tx = trackL + 16.0; tx < trackR; tx += 36.0) {
							this._drawLine(new Vector2(tx, ty - 4.0), new Vector2(tx, ty + 4.0), c.withAlpha(0.35), 2.0);
						}
					}
				} else if (mv.axis === "y") {
					if (mv.style === "wave") {
						const wavePulse = 0.5 + 0.5 * Math.sin((a.stage_tick || 0) * 0.08 + i);
						this._drawRect(new Rect2(r.position.x - 6.0, r.end.y, r.size.x + 12.0, 6.0), c.withAlpha(0.22 + 0.14 * wavePulse), true);
					} else {
						const minY = (r._baseY ?? r.position.y) - mv.amp;
						const maxY = (r._baseY ?? r.position.y) + mv.amp + r.size.y;
						this._drawLine(new Vector2(r.position.x + 8.0, minY), new Vector2(r.position.x + 8.0, maxY), c.withAlpha(0.25), 2.0);
						this._drawLine(new Vector2(r.end.x - 8.0, minY), new Vector2(r.end.x - 8.0, maxY), c.withAlpha(0.25), 2.0);
					}
				}
			}
			this._drawRect(r, new Color(0.07, 0.06, 0.15, 0.92), true);
			this._drawRect(new Rect2(r.position.x, r.position.y, r.size.x, 4.0), c, true);
			this._drawRect(r, mv ? Color.fromHex("ffd166", 0.85) : c.withAlpha(0.7), false, 1.5);
			if (mv && mv.style === "train") {
				this._drawCircle(new Vector2(r.position.x + 24.0, r.end.y + 3.0), 4.0, Color.fromHex("ffd166", 0.85));
				this._drawCircle(new Vector2(r.end.x - 24.0, r.end.y + 3.0), 4.0, Color.fromHex("ffd166", 0.85));
			}
		}
	}

	_draw_mode() {
		const a = this.app;
		this._draw_stage();
		this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.04, 0.03, 0.09, 0.72), true);

		const title_r = new Rect2((a.W - 600.0) * 0.5, 90.0, 600.0, 95.0);
		this._draw_glass_panel(title_r, Color.fromHex("ffd166"), new Color(0.08, 0.07, 0.16, 0.95), true);
		this._text("Super Cangrejos Bros", 148, 54, Color.fromHex("ffd166"), title_r.position.x, title_r.size.x);
		this._draw_badge(new Rect2((a.W - 300.0) * 0.5, 158.0, 300.0, 20.0), `★ ${APP_VERSION_LABEL} ★`, Color.fromHex("00e5ff"), new Color(0, 0, 0, 0.7), Color.fromHex("00e5ff", 0.5), 11);

		const opts = ["1 JUGADOR  (vs CPU)", "2 JUGADORES  (Local)", "MULTIJUGADOR ONLINE", "ENTRENAMIENTO", "OPCIONES Y CONTROLES", "SALIR DEL JUEGO"];
		const pulse = 0.5 + 0.5 * Math.sin(this._nowMs() * 0.007);
		const btn_w = 440.0;
		const btn_h = 48.0;
		const btn_x = (a.W - btn_w) * 0.5;

		for (let i = 0; i < opts.length; i++) {
			const sel = i === a.mode_idx;
			const by = 230.0 + i * 62.0;
			const br = new Rect2(btn_x, by, btn_w, btn_h);

			const bg_col = sel ? Color.fromHex("00e5ff", 0.25 + 0.1 * pulse) : new Color(0.08, 0.07, 0.16, 0.8);
			const border_col = sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.2);
			this._drawRect(br, bg_col, true);
			this._drawRect(br, border_col, false, sel ? 2.5 : 1.0);

			if (sel) {
				this._drawRect(new Rect2(btn_x, by, 8.0, btn_h), Color.fromHex("ffd166"), true);
				this._text("►", by + 31.0, 18, Color.fromHex("ffd166"), btn_x + 16.0, 24.0);
			}

			const label_x = btn_x + (sel ? 36.0 : 18.0);
			this._drawString(new Vector2(label_x, by + 31.0), opts[i], "left", btn_w - 50.0, 18, sel ? Color.WHITE : new Color(0.85, 0.85, 0.9, 0.65));
		}

		this._text("[W / S / Stick / D-Pad] Moverse     [ENTER / Botón A / Clic] Seleccionar     [Mando: (+)] Opciones", 612, 14, new Color(1, 1, 1, 0.65));
		this._drawString(new Vector2(0, 638), `v${APP_VERSION}`, "right", a.W - 12.0, 11, new Color(1, 1, 1, 0.3));
	}

	_draw_select() {
		const a = this.app;
		this._draw_stage();
		this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.04, 0.03, 0.08, 0.85), true);

		const header_r = new Rect2((a.W - 480.0) * 0.5, 14.0, 480.0, 42.0);
		this._draw_glass_panel(header_r, Color.fromHex("ffd166"), new Color(0.08, 0.07, 0.16, 0.9), false);
		this._text("ELIGE TU LUCHADOR", 42.0, 26, Color.fromHex("ffd166"), header_r.position.x, header_r.size.x);

		for (let i = 0; i < a.chars.length; i++) {
			const c_data = a.chars[i];
			const c_name = c_data.name;
			const c_col = c_data.color;
			const r = a._cell_rect(i);
			const is_placeholder = isValidIntString(c_name);

			const is_p1_here = a.p1_idx === i;
			const is_p2_here = a.p2_idx === i;

			let cell_border = new Color(1, 1, 1, 0.25);
			if (is_p1_here && is_p2_here) cell_border = Color.fromHex("ffd166");
			else if (is_p1_here) cell_border = Color.fromHex("00e5ff");
			else if (is_p2_here) cell_border = Color.fromHex("ff4d6d");

			const cell_bg = (is_p1_here || is_p2_here) ? c_col.withAlpha(0.18) : new Color(0.07, 0.06, 0.14, 0.85);
			this._draw_glass_panel(r, cell_border, cell_bg, is_p1_here || is_p2_here);

			if (is_placeholder) {
				this._draw_portrait(c_name, c_col, new Rect2(r.position.x + 4.0, r.position.y + 4.0, r.size.x - 8.0, r.size.y - 8.0));
			} else {
				const port_r = new Rect2(r.position.x + 4.0, r.position.y + 3.0, r.size.x - 8.0, r.size.y - 20.0);
				this._draw_portrait(c_name, c_col, port_r);
				const banner_r = new Rect2(r.position.x + 3.0, r.position.y + r.size.y - 15.0, r.size.x - 6.0, 13.0);
				this._drawRect(banner_r, new Color(0, 0, 0, 0.7), true);
				this._drawString(new Vector2(banner_r.position.x, banner_r.position.y + 10.0), Fighter.display_name(c_name), "center", banner_r.size.x, 10, Color.WHITE);
			}

			if (is_p1_here) {
				this._draw_badge(new Rect2(r.position.x + 2.0, r.position.y + 2.0, 26.0, 13.0), "P1", Color.BLACK, Color.fromHex("00e5ff"), Color.TRANSPARENT, 10);
			}
			if (is_p2_here) {
				this._draw_badge(new Rect2(r.end.x - 34.0, r.position.y + 2.0, 32.0, 13.0), a.vs_bot ? "CPU" : "P2", Color.BLACK, Color.fromHex("ff4d6d"), Color.TRANSPARENT, 10);
			}
		}

		this._draw_smash_card(a.p1_idx, true, a.p1_locked);
		this._draw_smash_card(a.p2_idx, false, a.p2_locked);

		this._text("[W/A/S/D / Flechas / Clic] Moverse     [J / ESPACIO / Botón A] Fijar     [C / TAB / LB / RB] Nivel CPU     [ESC] Volver", 636, 13, new Color(1, 1, 1, 0.7));
	}

	_draw_stage_select() {
		const a = this.app;
		this._draw_stage();
		this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.04, 0.03, 0.08, 0.85), true);

		const header_r = new Rect2((a.W - 560.0) * 0.5, 14.0, 560.0, 44.0);
		this._draw_glass_panel(header_r, Color.fromHex("ffd166"), new Color(0.08, 0.07, 0.16, 0.9), false);
		this._text("SELECCIONA EL ESCENARIO FLOTANTE", 44.0, 24, Color.fromHex("ffd166"), header_r.position.x, header_r.size.x);

		const cur_st = a.stages[a.stage_idx];
		const bg_tex = a._get_bg_texture(cur_st.image);

		const grid_ox = 24.0;
		const grid_oy = 74.0;
		const card_w = 136.0;
		const card_h = 158.0;
		const gap_x = 12.0;
		const gap_y = 12.0;
		const cols = 4;
		const pulse = 0.5 + 0.5 * Math.sin(this._nowMs() * 0.008);

		for (let i = 0; i < a.stages.length; i++) {
			const st = a.stages[i];
			const col = i % cols;
			const row = Math.floor(i / cols);
			const rx = grid_ox + col * (card_w + gap_x);
			const ry = grid_oy + row * (card_h + gap_y);
			const card_r = new Rect2(rx, ry, card_w, card_h);
			const is_sel = i === a.stage_idx;

			const border_col = is_sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.25);
			const bg_col = is_sel ? st.color.withAlpha(0.25 + 0.1 * pulse) : new Color(0.06, 0.05, 0.12, 0.9);
			this._draw_glass_panel(card_r, border_col, bg_col, is_sel);

			const thumb_tex = a._get_bg_texture(st.image);
			const thumb_r = new Rect2(rx + 6.0, ry + 6.0, card_w - 12.0, 92.0);
			if (thumb_tex) {
				this._drawTextureRect(thumb_tex, thumb_r);
				this._drawRect(thumb_r, Color.fromHex(is_sel ? "ffd166" : "ffffff", is_sel ? 0.4 : 0.2), false, 1.5);
			} else {
				this._drawRect(thumb_r, st.color.withAlpha(0.4), true);
			}

			const tag_y = ry + 104.0;
			this._draw_badge(new Rect2(rx + 6.0, tag_y, card_w - 12.0, 18.0), st.location.toUpperCase(), Color.BLACK, st.color, Color.TRANSPARENT, 10);
			this._drawString(new Vector2(rx + 4.0, tag_y + 32.0), st.name, "center", card_w - 8.0, 12, is_sel ? Color.WHITE : new Color(0.85, 0.85, 0.9));

			if (is_sel) {
				this._draw_badge(new Rect2(rx + (card_w - 60.0) * 0.5, ry - 8.0, 60.0, 16.0), "★ ELEGIDO", Color.BLACK, Color.fromHex("ffd166"), Color.WHITE, 9);
			}
		}

		const spot_x = 630.0;
		const spot_y = 74.0;
		const spot_w = 498.0;
		const spot_h = 380.0;
		const spot_r = new Rect2(spot_x, spot_y, spot_w, spot_h);

		const cur_col = cur_st.color;
		this._draw_glass_panel(spot_r, cur_col, new Color(0.06, 0.05, 0.13, 0.95), true);

		const big_photo_r = new Rect2(spot_x + 16.0, spot_y + 16.0, spot_w - 32.0, 230.0);
		if (bg_tex) {
			this._drawTextureRect(bg_tex, big_photo_r);
			this._drawRect(big_photo_r, cur_col, false, 2.0);
		} else {
			this._drawRect(big_photo_r, cur_col.withAlpha(0.3), true);
		}

		const match_str = `⚔ COMBATE A 3 VIDAS (STOCKS): ${Fighter.display_name(a.chars[a.p1_idx].name)} VS ${Fighter.display_name(a.chars[a.p2_idx].name)}`;
		this._draw_badge(new Rect2(spot_x + 16.0, spot_y + 262.0, spot_w - 32.0, 24.0), match_str, Color.WHITE, Color.fromHex("00e5ff", 0.2), Color.fromHex("00e5ff", 0.6), 12);

		const go_btn_r = new Rect2(spot_x + 16.0, spot_y + 298.0, spot_w - 32.0, 48.0);
		const go_pulse = 0.5 + 0.5 * Math.sin(this._nowMs() * 0.01);
		this._drawRect(go_btn_r, Color.fromHex("ffd166", 0.3 + 0.2 * go_pulse), true);
		this._drawRect(go_btn_r, Color.fromHex("ffd166"), false, 2.5);
		this._text("► [ ENTER / BOTÓN A ]  ¡LUCHAR AQUÍ! ◄", go_btn_r.position.y + 30.0, 18, Color.WHITE, go_btn_r.position.x, go_btn_r.size.x);

		this._text("[W/A/S/D / Flechas / Clic] Elegir Escenario     [ENTER / Botón A] Iniciar Combate     [ESC] Cambiar Luchadores", 636, 13, new Color(1, 1, 1, 0.7));
	}

	_draw_options() {
		const a = this.app;
		this._draw_stage();
		this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.04, 0.03, 0.08, 0.82), true);

		this._text("AJUSTES Y CONTROLES", 65, 40, Color.fromHex("ffd166"));
		this._text("P1: WASD + Espacio (Salto) + Y (Puño), U (Patada), I (Ulti) | P2: Flechas + Num 0 (Salto) + L (Puño), Ñ (Patada), K (Ulti)", 92, 16, new Color(1, 1, 1, 0.6));
		this._text("AGARRE: P1 = H  |  P2 = P  |  Mando = LB / RB     (en agarre: dirección = lanzar, PUÑO = pellizco)", 107, 12, Color.fromHex("00e5ff", 0.8));

		const tab_names = ["J1 TECLADO", "J1 MANDO", "J2 TECLADO", "J2 MANDO", "SISTEMA"];
		const tab_w = 155.0;
		const tab_gap = 10.0;
		const tab_ox = (a.W - (5 * tab_w + 4 * tab_gap)) * 0.5;
		const tab_y = 115.0;

		for (let t = 0; t < 5; t++) {
			const tr = new Rect2(tab_ox + t * (tab_w + tab_gap), tab_y, tab_w, 36.0);
			const is_sel = t === a.opt_tab;
			const bg = is_sel ? Color.fromHex("00e5ff", 0.25) : new Color(0, 0, 0, 0.5);
			const border = is_sel ? Color.fromHex("00e5ff") : new Color(1, 1, 1, 0.2);
			this._drawRect(tr, bg, true);
			this._drawRect(tr, border, false, is_sel ? 2.0 : 1.0);
			this._text(tab_names[t], tab_y + 24.0, 14, is_sel ? Color.WHITE : new Color(1, 1, 1, 0.6), tr.position.x, tr.size.x);
		}

		this._text("[Q / E] o [LB / RB] o [← / →] Cambiar Pestaña", 175, 14, Color.fromHex("00e5ff", 0.8));

		const box_w = 780.0;
		const box_h = 390.0;
		const box_r = new Rect2((a.W - box_w) * 0.5, 190.0, box_w, box_h);
		this._draw_glass_panel(box_r, Color.fromHex("6c5ce7", 0.6), new Color(0.06, 0.05, 0.13, 0.94), true);

		if (a.opt_tab <= 3) {
			const is_p1 = a.opt_tab === 0 || a.opt_tab === 1;
			const is_keys = a.opt_tab === 0 || a.opt_tab === 2;
			const rows_data = [];
			for (const act of InputManager.ACTION_ORDER) {
				const act_name = InputManager.ACTION_LABELS[act];
				const bound_str = is_keys
					? a._key_name((is_p1 ? a.p1_keys : a.p2_keys)[act] ?? "")
					: a._joy_button_name((is_p1 ? a.p1_pad : a.p2_pad)[act] ?? 0);
				rows_data.push([act_name, bound_str]);
			}
			rows_data.push(["Restablecer controles de este dispositivo a valores de fábrica", "RESTABLECER"]);
			rows_data.push(["Guardar y volver", "VOLVER"]);

			for (let r_idx = 0; r_idx < rows_data.length; r_idx++) {
				const ry = box_r.position.y + 12.0 + r_idx * 35.0;
				const row_r = new Rect2(box_r.position.x + 20.0, ry, box_w - 40.0, 28.0);
				const is_row_sel = r_idx === a.opt_row;

				if (is_row_sel) {
					this._drawRect(row_r, Color.fromHex("00e5ff", 0.2), true);
					this._drawRect(row_r, Color.fromHex("00e5ff"), false, 1.5);
					this._text("►", ry + 19.0, 15, Color.fromHex("ffd166"), row_r.position.x - 14.0, 20.0);
				}

				const txt_col = is_row_sel ? Color.WHITE : new Color(0.85, 0.85, 0.9);
				this._drawString(new Vector2(row_r.position.x + 12.0, ry + 19.0), rows_data[r_idx][0], "left", 450.0, 13, txt_col);

				const pill_r = new Rect2(row_r.position.x + row_r.size.x - 190.0, ry + 2.0, 180.0, 24.0);
				const pill_bg = is_row_sel ? Color.fromHex("ffd166", 0.25) : new Color(0, 0, 0, 0.4);
				const pill_border = is_row_sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.25);
				this._drawRect(pill_r, pill_bg, true);
				this._drawRect(pill_r, pill_border, false, 1.0);
				this._text(rows_data[r_idx][1], ry + 17.0, 12, is_row_sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.8), pill_r.position.x, pill_r.size.x);
			}
		} else {
			const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
			const sys_rows = [
				["Música de fondo", !a.music_muted ? "ACTIVADA" : "SILENCIADA"],
				["Modo Pantalla Completa", isFs ? "SÍ" : "NO"],
				["Dificultad de la CPU (Bot)", `◄  ${a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty]}  ►`],
				["Visualizar Hitboxes / Debug (F1)", a.debug_boxes ? "ACTIVADO" : "DESACTIVADO"],
				["Restablecer TODOS los controles y ajustes", "RESTABLECER TODO"],
				["Guardar y volver", "VOLVER"],
			];
			for (let s_idx = 0; s_idx < sys_rows.length; s_idx++) {
				const ry = box_r.position.y + 22.0 + s_idx * 48.0;
				const row_r = new Rect2(box_r.position.x + 30.0, ry, box_w - 60.0, 38.0);
				const is_row_sel = s_idx === a.opt_row;

				if (is_row_sel) {
					this._drawRect(row_r, Color.fromHex("00e5ff", 0.2), true);
					this._drawRect(row_r, Color.fromHex("00e5ff"), false, 1.5);
					this._text("►", ry + 25.0, 18, Color.fromHex("ffd166"), row_r.position.x - 16.0, 20.0);
				}

				const txt_col = is_row_sel ? Color.WHITE : new Color(0.85, 0.85, 0.9);
				this._drawString(new Vector2(row_r.position.x + 16.0, ry + 25.0), sys_rows[s_idx][0], "left", 450.0, 15, txt_col);

				const pill_r = new Rect2(row_r.position.x + row_r.size.x - 220.0, ry + 3.0, 205.0, 32.0);
				const pill_bg = is_row_sel ? Color.fromHex("ffd166", 0.25) : new Color(0, 0, 0, 0.4);
				const pill_border = is_row_sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.25);
				this._drawRect(pill_r, pill_bg, true);
				this._drawRect(pill_r, pill_border, false, 1.0);
				this._text(sys_rows[s_idx][1], ry + 23.0, 13, is_row_sel ? Color.fromHex("ffd166") : new Color(1, 1, 1, 0.8), pill_r.position.x, pill_r.size.x);
			}
		}

		this._text("[W / S / Stick / D-Pad] Navegar     [ENTER / Botón A / Clic] Modificar     [ESC / Botón B] Volver", 608, 14, new Color(1, 1, 1, 0.6));

		if (a.rebind_target != null) {
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0, 0, 0, 0.75), true);
			const modal_r = new Rect2((a.W - 560.0) * 0.5, (a.H - 220.0) * 0.5, 560.0, 220.0);
			this._draw_glass_panel(modal_r, Color.fromHex("ffd166"), new Color(0.08, 0.07, 0.16, 0.96), true);
			this._text("ASIGNAR NUEVO CONTROL", modal_r.position.y + 45.0, 26, Color.fromHex("ffd166"), modal_r.position.x, modal_r.size.x);
			const act_label = InputManager.ACTION_LABELS[a.rebind_target.action] || a.rebind_target.action;
			const target_str = `JUGADOR ${a.rebind_target.player} - ${act_label.toUpperCase()}`;
			this._text(target_str, modal_r.position.y + 85.0, 18, Color.fromHex("00e5ff"), modal_r.position.x, modal_r.size.x);
			this._text("Pulsa la nueva tecla o botón del mando...", modal_r.position.y + 130.0, 16, Color.WHITE, modal_r.position.x, modal_r.size.x);
			this._text("Pulsa [ ESC ] o [ START / SELECT ] para cancelar", modal_r.position.y + 175.0, 13, new Color(1, 1, 1, 0.55), modal_r.position.x, modal_r.size.x);
		}
	}

	_draw_pause() {
		const a = this.app;
		this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.04, 0.03, 0.08, 0.72), true);
		const card_w = 420.0;
		const card_h = 350.0;
		const card_r = new Rect2((a.W - card_w) * 0.5, (a.H - card_h) * 0.5, card_w, card_h);
		this._draw_glass_panel(card_r, Color.fromHex("00e5ff"), new Color(0.07, 0.06, 0.14, 0.94), true);

		if (NetworkManager.is_online) {
			this._text("La partida online sigue en marcha", card_r.position.y - 14.0, 16, Color.fromHex("ff4d6d"), card_r.position.x, card_r.size.x);
		}
		this._text("PAUSA", card_r.position.y + 50.0, 36, Color.fromHex("ffd166"), card_r.position.x, card_r.size.x);
		this._drawLine(new Vector2(card_r.position.x + 30.0, card_r.position.y + 68.0), new Vector2(card_r.position.x + card_w - 30.0, card_r.position.y + 68.0), Color.fromHex("00e5ff", 0.4), 1.0);

		const opts = ["CONTINUAR COMBATE", "OPCIONES Y CONTROLES", "REINICIAR COMBATE", "SALIR AL MENÚ PRINCIPAL"];
		for (let i = 0; i < opts.length; i++) {
			const is_sel = i === a.pause_idx;
			const btn_r = new Rect2(card_r.position.x + 30.0, card_r.position.y + 90.0 + i * 54.0, card_w - 60.0, 42.0);
			this._drawRect(btn_r, is_sel ? Color.fromHex("00e5ff", 0.22) : new Color(0, 0, 0, 0.4), true);
			this._drawRect(btn_r, is_sel ? Color.fromHex("00e5ff") : new Color(1, 1, 1, 0.2), false, is_sel ? 2.0 : 1.0);
			this._text((is_sel ? "> " : "") + opts[i], btn_r.position.y + 27.0, 16, is_sel ? Color.WHITE : new Color(1, 1, 1, 0.6), btn_r.position.x, btn_r.size.x);
		}

		this._text("[W / S / Stick / D-Pad] Moverse     [ENTER / Botón A / Clic] Aceptar     [Mando: (+)] Reanudar", card_r.position.y + card_h - 18.0, 12, new Color(1, 1, 1, 0.5), card_r.position.x, card_r.size.x);
	}

	// Ancla de NOAH y su explosión en abanico (an.dir).
	_draw_anchors() {
		for (const an of this.app.anchors) {
			if (an.boom >= 0) {
				const part = this.app._get_sprite("res://sprites/noah/noah_particle.png");
				if (!part) continue;
				const t = clamp(an.boom / 24.0, 0.0, 1.0);
				const spread = 1.0 - (1.0 - t) * (1.0 - t);
				const col = Color.WHITE.withAlpha(clamp(2.0 - t * 2.0, 0.0, 1.0));
				// 14 partículas en abanico, como mucho a 200 px (el alcance del daño)
				for (let i = 0; i < 14; i++) {
					const ang = (((i * 5) % 14) / 13.0 - 0.5) * 2.2;
					const r = spread * (50.0 + ((i * 37) % 100) * 1.5);
					const w = 26.0 + (i % 3) * 8.0;
					const h = w * this._texH(part) / this._texW(part);
					const x = an.x + an.dir * Math.cos(ang) * r;
					const y = an.y - 28.0 + Math.sin(ang) * r * 0.7;
					this._drawTextureRect(part, new Rect2(x - w * 0.5, y - h * 0.5, w, h), col);
				}
				continue;
			}
			const name = an.fuse >= 0 ? "noah_anchor_charged" : "noah_anchor";
			const tex = this.app._get_sprite(`res://sprites/noah/${name}.png`);
			if (!tex) continue;
			const w = 56.0;
			const h = w * this._texH(tex) / this._texW(tex);
			this._drawTextureRect(tex, new Rect2(an.x - w * 0.5, an.y - h, w, h), Color.WHITE, true);
		}
	}

	_draw_fight() {
		const a = this.app;
		if (a.duel_3d && a.page === a.Page.FIGHT) {
			a.duel_3d.render(this.ctx, a.W, a.H, this.dpr);
			return;
		}

		a.world_mode = true;
		this._resetTransform();
		this._draw_world_stage();
		this._draw_anchors();
		this._draw_fighter(a.p2);
		this._draw_fighter(a.p1);
		this._draw_nail_swing_fx(a.p2);
		this._draw_nail_swing_fx(a.p1);
		this._draw_hit_slash_fx(a.p2);
		this._draw_hit_slash_fx(a.p1);
		this._draw_ultimates();

		for (const b of a.blast_effects) {
			const rad = b.t * 8.0;
			const alpha = clamp(1.0 - b.t / 40.0, 0.0, 1.0);
			this._drawCircle(b.pos, rad, b.col.withAlpha(alpha * 0.7));
			this._drawCircle(b.pos, rad * 0.5, new Color(1, 1, 1, alpha));
		}

		if (a.debug_boxes) {
			for (const f of [a.p1, a.p2]) {
				this._drawRect(f.hurtbox(), new Color(0, 1, 0), false, 2.0);
				if (f.is_active()) {
					if (f.is_yoseryago() && f.state === Fighter.St.PUNCH) {
						const c = f.yose_beam_center();
						const th = Number(f.data().hh ?? 36.0);
						const L = 2000.0;
						const col = new Color(1, 0, 0, 0.45);
						this._drawLine(new Vector2(c.x - L, c.y), new Vector2(c.x + L, c.y), col, th);
						this._drawLine(new Vector2(c.x, c.y - L), new Vector2(c.x, c.y + L), col, th);
						this._drawLine(new Vector2(c.x - L, c.y - L), new Vector2(c.x + L, c.y + L), col, th);
						this._drawLine(new Vector2(c.x - L, c.y + L), new Vector2(c.x + L, c.y - L), col, th);
					} else {
						this._drawRect(f.atk_rect(), new Color(1, 0, 0, 0.5), true);
					}
				}
				if (f.grab_active()) this._drawRect(f.grab_rect(), new Color(0, 0.6, 1, 0.5), true);
			}
		}

		a.world_mode = false;
		this._resetTransform();

		this._draw_undertale();
		this._draw_carnaval();
		this._draw_duel();

		const in_scene = Object.keys(a.carnaval).length > 0 || Object.keys(a.undertale).length > 0;
		if (in_scene) {
			this._draw_smash_hud_panel(a.p1, new Vector2(250.0, a.H - 75.0), true);
			this._draw_smash_hud_panel(a.p2, new Vector2(a.W - 250.0, a.H - 75.0), false);
		}
	}

	_draw_smash_hud_panel(f, center, is_p1) {
		const a = this.app;
		const box_w = 260.0;
		const box_h = 86.0;
		const box_r = new Rect2(center.x - box_w * 0.5, center.y - box_h * 0.5, box_w, box_h);

		const p_col = is_p1 ? Color.fromHex("00e5ff") : Color.fromHex("ff4d6d");
		this._draw_glass_panel(box_r, p_col, new Color(0.05, 0.04, 0.12, 0.92), true);

		const port_cx = box_r.position.x + (is_p1 ? 34.0 : box_w - 34.0);
		const port_cy = box_r.position.y + 40.0;
		this._drawCircle(new Vector2(port_cx, port_cy), 24.0, f.color.withAlpha(0.25));
		this._drawCircle(new Vector2(port_cx, port_cy), 22.0, new Color(0.08, 0.07, 0.16));
		this._drawCircle(new Vector2(port_cx, port_cy), 22.0, p_col);
		let p_label = is_p1 ? "P1" : (a.vs_bot ? "CPU" : "P2");
		if (NetworkManager.is_online && !is_p1) p_label = "P2";
		this._drawString(new Vector2(port_cx - 14.0, port_cy + 5.0), p_label, "center", 28.0, 13, Color.BLACK);

		const text_x = box_r.position.x + (is_p1 ? 68.0 : 14.0);
		const text_w = box_w - 82.0;
		let name_str = (is_p1 || !a.vs_bot) ? Fighter.display_name(f.char_name) : `${Fighter.display_name(f.char_name)} (${a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty]})`;
		if (NetworkManager.is_online && !is_p1) name_str = Fighter.display_name(f.char_name);
		this._drawString(new Vector2(text_x, box_r.position.y + 17.0), name_str, is_p1 ? "left" : "right", text_w, 14, Color.WHITE);

		const stock_y = box_r.position.y + 22.0;
		const stock_gap = 14.0;
		const stock_start_x = is_p1 ? text_x : text_x + text_w - 3.0 * stock_gap;
		for (let s = 0; s < Fighter.MAX_STOCKS; s++) {
			const sx = stock_start_x + s * stock_gap;
			const sc = s < f.stocks ? f.color : new Color(1, 1, 1, 0.15);
			this._drawCircle(new Vector2(sx + 5.0, stock_y + 6.0), 5.0, sc);
			if (s < f.stocks) this._drawArc(new Vector2(sx + 5.0, stock_y + 6.0), 5.0, 0.0, TAU, Color.WHITE, 1.0);
		}
		if (f.is_madeline()) {
			const maxD = f.max_dash_charges();
			const gemBaseX = is_p1 ? (stock_start_x + Fighter.MAX_STOCKS * stock_gap + 10.0) : (text_x + 8.0);
			const gemY = stock_y + 6.0;
			for (let g = 0; g < maxD; g++) {
				const gx = gemBaseX + g * 14.0;
				const charged = g < f.dash_charges;
				const gCol = !charged ? new Color(0.1, 0.15, 0.25, 0.8) : (f.dash_charges >= 2 ? Color.fromHex("ff77a8") : Color.fromHex("ff3b5c"));
				const pts = [
					new Vector2(gx, gemY - 5.5),
					new Vector2(gx + 5.0, gemY),
					new Vector2(gx, gemY + 5.5),
					new Vector2(gx - 5.0, gemY),
				];
				this._drawPolygon(pts, gCol);
				this._drawPolyline([...pts, pts[0]], charged ? Color.WHITE : Color.fromHex("38bdf8", 0.85), 1.3);
			}
		}

		const ult_bar_r = new Rect2(text_x, box_r.position.y + 36.0, text_w, 6.0);
		this._drawRect(ult_bar_r, new Color(0, 0, 0, 0.6), true);
		const ult_frac = clamp(f.ult_charge / 100.0, 0.0, 1.0);
		const ult_fill_w = text_w * ult_frac;
		const ult_fill_x = is_p1 ? text_x : text_x + text_w - ult_fill_w;
		const ult_col = f.ult_ready() ? Color.fromHex("ffd166") : Color.fromHex("00e5ff");
		this._drawRect(new Rect2(ult_fill_x, box_r.position.y + 36.0, ult_fill_w, 6.0), ult_col, true);
		this._drawRect(ult_bar_r, new Color(1, 1, 1, 0.3), false, 1.0);

		const pct = f.damage_percent;
		const pct_str = `${Math.round(pct)}%`;
		let pct_col = Color.WHITE;
		if (pct >= 150.0) pct_col = Color.fromHex("ff2a2a");
		else if (pct >= 100.0) pct_col = Color.fromHex("ff7b00");
		else if (pct >= 50.0) pct_col = Color.fromHex("ffd166");

		const now = this._nowMs();
		let shake = new Vector2(0, 0);
		if (pct >= 100.0) {
			const st = now * 0.05;
			shake = new Vector2(Math.sin(st) * 1.5, Math.cos(st * 1.3) * 1.5);
		}

		const pct_pos_x = text_x + shake.x;
		const pct_pos_y = box_r.position.y + 74.0 + shake.y;
		this._drawString(new Vector2(pct_pos_x, pct_pos_y), pct_str, is_p1 ? "left" : "right", text_w - 50.0, 32, pct_col);

		const ult_label_x = is_p1 ? text_x + text_w - 48.0 : text_x;
		if (f.ult_ready()) {
			const pulse = 0.5 + 0.5 * Math.sin(now * 0.015);
			this._drawString(new Vector2(ult_label_x, pct_pos_y - 4.0), "★ULTI★", "center", 48.0, 12, Color.fromHex("ffd166", 0.7 + 0.3 * pulse));
		} else {
			this._drawString(new Vector2(ult_label_x, pct_pos_y - 4.0), `U:${Math.floor(f.ult_charge)}%`, "center", 48.0, 10, new Color(1, 1, 1, 0.45));
		}
	}

	_get_state_string(state) {
		switch (state) {
			case Fighter.St.IDLE: return "idle";
			case Fighter.St.WALK: return "walk";
			case Fighter.St.JUMP: return "jump";
			case Fighter.St.CROUCH: return "crouch";
			case Fighter.St.PUNCH: return "punch";
			case Fighter.St.KICK: return "kick";
			case Fighter.St.SPECIAL: return "special";
			case Fighter.St.HIT: return "hit";
			case Fighter.St.KNOCKDOWN: return "knockdown";
			case Fighter.St.KO: return "ko";
			case Fighter.St.ULTIMATE: return "punch";
			case Fighter.St.GRAB: return "grab";
			case Fighter.St.HOLD: return "hold";
			case Fighter.St.GRABBED: return "grabbed";
			case Fighter.St.THROW: return "throw";
		}
		return "idle";
	}

	_hollowknight_slash_sprite(f) {
		// Body pose for the nail swing. The visible blade comes from the slash arc
		// effect (see _draw_nail_swing_fx), so we only pick poses whose own nail
		// does not point in the wrong direction.
		const dt = f.data();
		const total = Math.max(1, (dt.startup | 0) + (dt.active | 0) + (dt.recovery | 0));
		const t = clamp(f.frame / total, 0.0, 0.9999);
		const st = f.stance;
		if (st === "up" || st === "air_up") {
			return `slash_up_${Math.min(4, Math.floor(t * 5))}`;
		}
		if (st === "down" || st === "crouch" || st === "air_down") {
			// slash_down_* draw the blade pointing up, so keep the body-only pose.
			return "slash_down_0";
		}
		// Side swings: upright body frames without the backwards blade.
		const side = [3, 4, 5, 5, 6, 10];
		return `slash_${side[Math.min(side.length - 1, Math.floor(t * side.length))]}`;
	}

	_nail_dir(f, st) {
		let dir_x = f.facing;
		let dir_y = 0.0;
		if (st === "up" || st === "air_up") { dir_x = 0.0; dir_y = -1.0; }
		else if (st === "down" || st === "crouch" || st === "air_down") { dir_x = 0.0; dir_y = 1.0; }
		return [dir_x, dir_y];
	}

	_draw_nail_swing_fx(f) {
		// Slash arc drawn while the Knight's nail attack is active (Hollow Knight only).
		if (!f || !f.is_hollowknight() || !f.is_attack_state()) return;
		if (f.state !== Fighter.St.PUNCH && f.state !== Fighter.St.KICK) return;
		const dt = f.data();
		const s0 = dt.startup | 0;
		const act = Math.max(1, dt.active | 0);
		if (f.frame < s0 || f.frame > s0 + act + 3) return;
		const t = clamp((f.frame - s0) / (act + 3), 0.0, 0.9999);
		this._draw_slash_arc(f, String(f.stance), 2 + Math.min(5, Math.floor(t * 6)), t, 0.95);
	}

	_draw_hit_slash_fx(f) {
		// Impact flash on connecting attacks. Hollow Knight only.
		if (!f || !f.is_hollowknight() || f.hit_slash_fx <= 0) return;
		const total = 12;
		const t = clamp((total - f.hit_slash_fx) / total, 0.0, 0.9999);
		const frame = 2 + Math.min(6, Math.floor(t * 7));
		const st = String(f.hit_slash_fx_stance || f.stance || "stand");
		this._draw_slash_arc(f, st, frame, t, Math.pow(1.0 - t, 1.6));
	}

	_draw_slash_arc(f, st, frame, t, alpha) {
		const tex = this.app._get_sprite(`res://sprites/hollowknight/hollowknight_dash_slash_effect_${frame}.png`);
		if (!tex) return;
		// Source art: long axis horizontal, cutting edge facing left. Mirror it for
		// rightward strikes and rotate it for vertical strikes.
		const [dir_x, dir_y] = this._nail_dir(f, st);
		let rot = 0.0;
		let flip = 1.0;
		if (dir_y !== 0.0) {
			rot = dir_y < 0.0 ? PI * 0.5 : -PI * 0.5;
		} else if (dir_x >= 0.0) {
			flip = -1.0;
		}
		const w = 150.0;
		const h = w * this._texH(tex) / this._texW(tex);
		let base_x = f.x + dir_x * 30.0;
		let base_y = st === "crouch" ? (f.y - 38.0) : (f.y - 62.0);
		if (dir_y < 0.0) { base_x = f.x; base_y = f.y - 106.0; }
		else if (dir_y > 0.0) { base_x = f.x; base_y = f.y - 12.0; }
		const travel = 8.0 + t * 30.0;
		const origin = new Vector2(base_x + dir_x * travel, base_y + dir_y * travel);
		const grow = 1.0 + t * 0.35;
		this._applyTransform(origin, rot, new Vector2(grow * flip, grow));
		this._drawTextureRect(tex, new Rect2(-w * 0.5, -h * 0.5, w, h), Color.WHITE.withAlpha(clamp(alpha, 0.0, 1.0)));
		this._resetTransform();
	}

	_sprite_candidates(f) {
		const s = this._get_state_string(f.state);
		const out = [];
		if (f.char_name.toUpperCase() === "FRAGA" && f.state === Fighter.St.KICK) {
			if (f.stance === "air_dash") out.push("dash_kick");
			else if (f.stance === "air_dive") out.push("dive_kick");
		}
		if (f.is_madeline()) {
			if (f.state === Fighter.St.IDLE) {
				const idx = Math.floor(this._nowMs() / 130) % 6;
				out.push(`idle_${idx}`, "idle");
			} else if (f.state === Fighter.St.WALK) {
				const idx = Math.floor((Math.abs(f.anim) / TAU) * 6) % 6;
				out.push(`walk_${idx}`, "walking_1", "walking_2", "walk");
			} else if (f.state === Fighter.St.JUMP) {
				out.push(f.vy > 1.0 ? "fall" : "jump", "jump");
			} else if (f.state === Fighter.St.KICK) {
				if (Math.abs(f.dash_dir_x) > 0.1) {
					const dIdx = clamp(Math.floor(f.frame / 4), 0, 3);
					out.push(`dash_${dIdx}`, "kick");
				} else if (f.dash_dir_y < 0) {
					out.push("kick_up", "jump");
				} else {
					out.push("kick_down", "fall");
				}
			}
		}
		if (f.is_hollowknight()) {
			if (f.state === Fighter.St.IDLE) {
				const idx = Math.floor(this._nowMs() / 150) % 6;
				out.push(`idle_${idx}`, "idle");
			} else if (f.state === Fighter.St.WALK) {
				const idx = Math.floor((Math.abs(f.anim) / TAU) * 6) % 6;
				out.push(`walk_${idx}`, "walking_1", "walking_2", "walk");
			} else if (f.state === Fighter.St.JUMP) {
				// Show the Monarch-Wings flourish for a few frames after the
				// second jump, then settle back into the normal jump/fall pose.
				if (f.double_jump_fx > 0) {
					// Wings stay spread (frames 0-1) for most of the flourish, then fold.
					const age = 52 - f.double_jump_fx;
					const idx = age < 14 ? 0 : (age < 30 ? 1 : (age < 38 ? 2 : (age < 46 ? 3 : 4)));
					out.push(`double_jump_${idx}`);
				}
				out.push(f.vy > 1.0 ? "fall" : "jump", "jump");
			} else if (f.is_attack_state()) {
				const slash = this._hollowknight_slash_sprite(f);
				if (slash) out.push(slash);
			}
		}
		if (f.state === Fighter.St.WALK) {
			const walk_phase = Math.abs(f.anim) % TAU;
			if (walk_phase < PI) {
				out.push("walking_1", "walking_2");
			} else {
				out.push("walking_2", "walking_1");
			}
			out.push("walk");
		}
		// NOAH: segundo frame de la patada normal, justo antes de colocar el ancla
		if (f.char_name.toUpperCase() === "NOAH" && f.state === Fighter.St.KICK && ["stand", "air", "air_side"].includes(f.stance) && f.frame >= f.data().startup) {
			out.push("kick_2");
		}
		// NOAH: patada abajo (la que detona el ancla), un solo frame
		if (f.char_name.toUpperCase() === "NOAH" && f.state === Fighter.St.KICK && (f.stance === "crouch" || f.stance === "down" || f.stance === "air_down")) {
			out.push("kick_down");
		}
		if (f.is_attack_state()) {
			out.push(`${s}_${f.stance}`);
		} else if (f.state === Fighter.St.SPECIAL) {
			out.push("special", "punch");
		}
		if (f.is_attack_state() || f.state === Fighter.St.SPECIAL) {
			if (f.stance.startsWith("air_")) {
				out.push(`${s}_air`);
				if (f.stance === "air_up") out.push(`${s}_up`);
				else if (f.stance === "air_down") out.push(`${s}_down`);
			} else if (f.stance === "crouch") out.push(`${s}_down`);
			else if (f.stance === "down") out.push(`${s}_crouch`);
			else if (f.stance === "side") out.push(`${s}_stand`);
			else if (f.stance === "stand") out.push(`${s}_side`);
		}
		out.push(s);
		if (s === "crouch") out.push("crocuch");
		if (f.state === Fighter.St.GRAB || f.state === Fighter.St.HOLD || f.state === Fighter.St.THROW) {
			out.push("punch");
		} else if (f.state === Fighter.St.GRABBED) {
			out.push("hit");
		}
		return out;
	}

	// Onda expansiva de YOSERYAGO (Futaba): anillos de datos que salen de su cuerpo.
	_draw_yose_shockwave(f, fx, fy) {
		if (!f.is_yoseryago() || !f.is_attack_state()) return;
		const dt = f.data();
		const startup = Math.max(dt.startup | 0, 1);
		const active = Math.max(dt.active | 0, 1);
		const recovery = Math.max(dt.recovery | 0, 1);
		if (f.frame > startup + active + recovery * 0.65) return;

		const isStar = f.state === Fighter.St.PUNCH;
		const c = f.yose_beam_center();
		const cx = fx;
		const cy = c.y;
		const hh = Number(dt.hh ?? 36.0);
		const bs = f.body_scale();

		const inStartup = f.frame <= startup;
		const chargeFrac = clamp(f.frame / startup, 0.0, 1.0);
		let fade;
		if (inStartup) {
			fade = 0.25 + 0.55 * chargeFrac;
		} else if (f.frame <= startup + active) {
			fade = 1.0;
		} else {
			fade = Math.max(0.0, 1.0 - (f.frame - startup - active) / (recovery * 0.65));
		}

		const colGreen = Color.fromHex("3dff9e");
		const colCyan = Color.fromHex("00e5ff");
		const colGold = Color.fromHex("ffd166");

		if (!isStar) {
			// YOSER: líneas horizontales de sonido por todo el mapa.
			if (inStartup) {
				const r = (12.0 + 26.0 * chargeFrac) * bs;
				this._drawArc(new Vector2(cx, cy), r, 0.0, TAU, colGreen.withAlpha(fade), 2.5);
				this._drawLine(new Vector2(cx - r * 2.2, cy), new Vector2(cx + r * 2.2, cy), colCyan.withAlpha(fade * 0.8), 3.0, true);
				return;
			}

			const xMin = -160.0;
			const xMax = Fighter.WORLD_W + 160.0;
			const beamAlpha = 0.24 * fade;
			this._drawRect(new Rect2(xMin, cy - hh * 0.5, xMax - xMin, hh), colGreen.withAlpha(beamAlpha), true);
			this._drawLine(new Vector2(xMin, cy), new Vector2(xMax, cy), Color.WHITE.withAlpha(0.85 * fade), 4.0 * fade);

			// 3 líneas horizontales acústicas con ondas de sonido por todo el mapa.
			const waves = [
				{ col: colGreen, amp: 13.0, freq: 0.055, speed: 0.55, w: 3.5 },
				{ col: colCyan, amp: 9.0, freq: 0.085, speed: -0.7, w: 2.5 },
				{ col: colGold, amp: 6.0, freq: 0.12, speed: 0.9, w: 2.0 },
			];
			const phaseT = f.frame * 0.4;
			for (let wi = 0; wi < waves.length; wi++) {
				const wv = waves[wi];
				const pts = [];
				for (let x = xMin; x <= xMax; x += 22.0) {
					const dist = Math.abs(x - cx);
					const env = 0.55 + 0.45 * Math.cos(dist * 0.008 - phaseT);
					const yOff = Math.sin(dist * wv.freq - phaseT * wv.speed + wi * 1.4) * wv.amp * env * fade;
					pts.push(new Vector2(x, cy + yOff));
				}
				this._drawPolyline(pts, wv.col.withAlpha(0.92 * fade), wv.w);
			}

			const coreR = (20.0 + (f.frame - startup) * 5.0) * bs;
			this._drawCircle(new Vector2(cx, cy), coreR * 0.45, Color.WHITE.withAlpha(0.75 * fade));
			this._drawArc(new Vector2(cx, cy), coreR, 0.0, TAU, colCyan.withAlpha(0.7 * fade), 2.5);
			return;
		}

		// YAGO: estrella de reina de ajedrez (8 direcciones) por todo el mapa.
		const L = 2100.0;
		const dirs = [
			[1, 0], [-1, 0], [0, 1], [0, -1],
			[Math.SQRT1_2, Math.SQRT1_2], [-Math.SQRT1_2, -Math.SQRT1_2],
			[Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2],
		];
		const axes = [
			[1, 0], [0, 1],
			[Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2],
		];

		if (inStartup) {
			// Carga más lenta: líneas guía de estrella de reina y anillo giratorio.
			const pulse = 0.55 + 0.45 * Math.sin(f.frame * 0.65);
			for (const [ax, ay] of axes) {
				const p1 = new Vector2(cx - ax * L, cy - ay * L);
				const p2 = new Vector2(cx + ax * L, cy + ay * L);
				this._drawLine(p1, p2, colCyan.withAlpha(0.16 + 0.34 * chargeFrac * pulse), 2.0 + 3.0 * chargeFrac);
			}
			const ringR = lerp(42.0, 14.0, chargeFrac) * bs;
			this._drawCircle(new Vector2(cx, cy), 14.0 * chargeFrac * bs, colGold.withAlpha(0.75));
			this._drawArc(new Vector2(cx, cy), ringR, 0.0, TAU, colGreen.withAlpha(0.9), 3.0);
			for (let i = 0; i < 8; i++) {
				const ang = i * (TAU / 8.0) + f.frame * 0.14;
				const sp = new Vector2(cx + Math.cos(ang) * ringR, cy + Math.sin(ang) * ringR);
				this._drawCircle(sp, 3.2, i % 2 === 0 ? colGold : colCyan);
			}
			return;
		}

		// Explosión estrella reina por todo el mapa.
		const burst = f.frame - startup;
		for (const [ax, ay] of axes) {
			const p1 = new Vector2(cx - ax * L, cy - ay * L);
			const p2 = new Vector2(cx + ax * L, cy + ay * L);
			this._drawLine(p1, p2, colGreen.withAlpha(0.32 * fade), hh * fade, true);
			this._drawLine(p1, p2, colCyan.withAlpha(0.72 * fade), hh * 0.48 * fade, true);
			this._drawLine(p1, p2, Color.WHITE.withAlpha(0.92 * fade), 6.0 * fade, true);
		}

		// Ondas sonoras viajando a lo largo de los 8 rayos de la reina.
		for (let ri = 0; ri < dirs.length; ri++) {
			const [dx, dy] = dirs[ri];
			const nx = -dy;
			const ny = dx;
			const pts = [];
			for (let d = 0; d <= 1400; d += 35) {
				const w = Math.sin(d * 0.05 - burst * 0.65 + ri) * 8.0 * fade;
				pts.push(new Vector2(cx + dx * d + nx * w, cy + dy * d + ny * w));
			}
			this._drawPolyline(pts, (ri % 2 === 0 ? colGold : colGreen).withAlpha(0.85 * fade), 2.5);
		}

		const starR = (26.0 + burst * 4.5) * bs;
		this._drawCircle(new Vector2(cx, cy), starR * 0.65, colGold.withAlpha(0.45 * fade));
		this._drawCircle(new Vector2(cx, cy), 14.0 * fade * bs, Color.WHITE.withAlpha(0.95 * fade));
	}

	_draw_fighter(f) {
		if (f.state === Fighter.St.ULTIMATE) return;
		let c = f.color;
		const fx = f.x;
		const fy = f.y;
		const d = f.facing;
		const fall = f.fall_amount();
		const is_madeline = f.is_madeline();
		const bs = f.body_scale();
		const label_y = is_madeline ? (fy - 76.0 + fall * 45.0) : (fy - 130.0 * bs + fall * 85.0 * bs);
		const now = this._nowMs();

		if (f.on_ground) {
			this._drawLine(new Vector2(fx - 24 * bs, fy + 4), new Vector2(fx + 24 * bs, fy + 4), new Color(0, 0, 0, 0.4), 6.0, true);
		}

		if (f.invulnerable_timer > 0) {
			if (f.has_armor()) {
				this._drawArc(new Vector2(fx, fy - 55.0), 50.0, 0.0, TAU, Color.fromHex("ff8c42", 0.85), 3.0);
			}
			const pulse = 0.5 + 0.5 * Math.sin(now * 0.02);
			this._drawCircle(new Vector2(fx, fy - 55.0 * bs), 55.0 * bs, Color.fromHex("00e5ff", 0.3 * pulse));
			this._drawArc(new Vector2(fx, fy - 55.0 * bs), 52.0 * bs, 0.0, TAU, Color.fromHex("00e5ff", 0.7 * pulse), 2.5);
		}

		if (f.charging) {
			const cf = clamp(f.kick_charge_time / f.max_kick_charge, 0.0, 1.0);
			const cpulse = 0.5 + 0.5 * Math.sin(now * 0.03);
			this._drawCircle(new Vector2(fx, fy - 55.0), 40.0 + 30.0 * cf, Color.fromHex("ff8c42", 0.12 + 0.3 * cf * cpulse));
			const bar_r = new Rect2(fx - 30.0, fy - 152.0, 60.0, 7.0);
			this._drawRect(bar_r, new Color(0, 0, 0, 0.7), true);
			this._drawRect(new Rect2(bar_r.position.x, bar_r.position.y, bar_r.size.x * cf, bar_r.size.y), Color.fromHex("ffd166").lerp(Color.fromHex("ff2a2a"), cf), true);
			this._drawRect(bar_r, Color.WHITE, false, 1.0);
		}

		if (f.pogo_flash > 0) {
			const k = clamp(f.pogo_flash / 12.0, 0.0, 1.0);
			const py = fy + 4.0;
			this._drawArc(new Vector2(fx, py), 16.0 + (1.0 - k) * 26.0, PI * 0.15, PI * 0.85, Color.fromHex("bfe3ff", k), 3.0);
			this._drawArc(new Vector2(fx, py), 8.0 + (1.0 - k) * 16.0, 0.0, TAU, Color.fromHex("7fd6ff", k * 0.7), 2.0);
		}

		const hairMode = is_madeline
			? (f.dash_charges >= 2 ? "pink" : (f.dash_charges <= 0 ? "cyan" : "red"))
			: "red";

		if (is_madeline) {
			// Update & render Celeste dash afterimage ghosts
			let trail = this._madelineTrails.get(f);
			if (!trail) {
				trail = [];
				this._madelineTrails.set(f, trail);
			}
			for (let ti = trail.length - 1; ti >= 0; ti--) {
				trail[ti].age += 1;
				if (trail[ti].age > 12) trail.splice(ti, 1);
			}
			for (const g of trail) {
				const ga = clamp(1.0 - g.age / 12.0, 0.0, 1.0) * 0.45;
				const gCol = g.col.withAlpha(ga);
				if (g.hair) {
					const gh = g.hair;
					const hairGhost = this._getTintedHairPart(gh.hairTex, g.hairHex);
					const bangsGhost = this._getTintedHairPart(gh.bangsTex, g.hairHex);
					this.ctx.save();
					this.ctx.imageSmoothingEnabled = false;
					this.ctx.globalAlpha = ga;
					this._resetTransform();
					for (let i = MADELINE_HAIR_SCALES.length; i >= 1; i--) {
						const sz = Math.max(3, Math.round(6 * MADELINE_HAIR_SCALES[i - 1])) * gh.pxScale;
						const nx = gh.nodes[i].x - sz * 0.5;
						const ny = gh.nodes[i].y - sz * 0.5;
						this.ctx.drawImage(hairGhost, nx, ny, sz, sz);
					}
					this._applyTransform(gh.nodes[0], gh.rot, new Vector2(gh.d, gh.squash));
					this.ctx.drawImage(bangsGhost, gh.bx, gh.by, gh.bw, gh.bh);
					this._resetTransform();
					this.ctx.restore();
				}
				this._applyTransform(g.origin, g.rot, new Vector2(g.d, g.squash));
				this._drawTextureRect(g.tex, g.rect, gCol, true);
				this._resetTransform();
			}
			if (f.state === Fighter.St.KICK && f.frame <= 5) {
				const ringK = f.frame / 5.0;
				const ringCol = hairMode === "pink" ? Color.fromHex("ff77a8", 0.75 * (1.0 - ringK)) : Color.fromHex("38bdf8", 0.75 * (1.0 - ringK));
				this._drawArc(new Vector2(fx, fy - 28.0), 10.0 + ringK * 24.0, 0.0, TAU, ringCol, 2.5);
			}
			if (f.buff_timer > 0) {
				const auraPulse = 0.5 + 0.5 * Math.sin(now * 0.015);
				this._drawCircle(new Vector2(fx, fy - 28.0), 26.0 + auraPulse * 4.0, Color.fromHex("ffd166", 0.14));
				for (let fi = 0; fi < 3; fi++) {
					const ang = now * 0.005 + fi * (TAU / 3.0);
					const mx = fx + Math.cos(ang) * 20.0;
					const my = fy - 29.0 + Math.sin(ang * 1.3) * 11.0;
					this._drawCircle(new Vector2(mx, my), 2.5, fi % 2 === 0 ? Color.fromHex("ffd166", 0.9) : Color.fromHex("ff77a8", 0.9));
				}
			}
		}

		const is_hit = f.hit_flash > 0;
		const char_file = f.char_name.toLowerCase();
		const is_yose = f.is_yoseryago();
		let tex = null;
		let candUsed = "idle";
		if (f.state !== Fighter.St.KNOCKDOWN) {
			for (const cand of this._sprite_candidates(f)) {
				tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_${cand}.png`);
				if (tex) {
					candUsed = cand;
					break;
				}
			}
		}
		let procedural = false;
		const moto = f.moto_timer > 0 ? this.app._get_sprite("res://sprites/daria/daria_moto.png") : null;
		if (moto) {
			tex = moto;
			candUsed = "moto";
		}
		if (!tex) {
			tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_idle.png`);
			candUsed = "idle";
			procedural = true;
		}

		if (tex) {
			const baseH = is_madeline ? 60.0 : (is_yose ? 160.0 * bs : 120.0);
			let h = baseH;
			if (f.char_name.toUpperCase() === "ALBA" && f.crouching()) {
				h = 60.0;
			} else if (!procedural && f.state === Fighter.St.CROUCH) {
				const idle_tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_idle.png`);
				if (idle_tex) h = baseH * this._texH(tex) / this._texH(idle_tex);
			} else if (!procedural && candUsed.startsWith("double_jump")) {
				// Taller crop includes the spread wings; keep the same pixel
				// scale so the body stays the same size and the wings sit above.
				const idle_tex = this.app._get_sprite(`res://sprites/${char_file}/${char_file}_idle.png`);
				if (idle_tex) h = baseH * this._texH(tex) / this._texH(idle_tex);
			}

			const poseH = POSE_HEIGHTS[f.char_name.toUpperCase()]?.[candUsed];
			if (!procedural && poseH) h = baseH * poseH;
			if (moto) h = 100.0;

			const w = this._texW(tex) * (h / this._texH(tex));
			let rot = 0.0;
			let squash = 1.0;
			let offset_x = 0.0;
			if (is_madeline && f.state === Fighter.St.KICK && Math.abs(f.dash_dir_x) > 0.1 && Math.abs(f.dash_dir_y) > 0.1) {
				rot = d * Math.atan2(f.dash_dir_y, Math.abs(f.dash_dir_x)) * 0.7;
			}
			if (procedural) {
				if (fall > 0.0) {
					rot = -d * (PI * 0.5) * fall;
				} else {
					if (f.crouching()) {
						squash = f.char_name.toUpperCase() === "ALBA" ? 0.5 : 0.65;
					}
					if (f.is_attack_state()) {
						const e = f.atk_extension();
						if (f.stance === "up" || f.stance === "air_up" || f.stance === "down" || f.stance === "crouch" || f.stance === "air_down") {
							rot = 0.0;
							offset_x = 0.0;
						} else {
							rot = d * 0.18 * e;
							offset_x = d * 14.0 * e;
						}
					} else if (f.state === Fighter.St.GRAB || f.state === Fighter.St.HOLD || f.state === Fighter.St.THROW) {
						rot = d * 0.1;
						offset_x = d * 10.0;
					}
				}
			}

			let origin = new Vector2(fx + offset_x, fy);
			let rect = new Rect2(-w * 0.5, -h, w, h);
			if (procedural && fall > 0.0) {
				origin = new Vector2(fx, fy - lerp(h * 0.5, w * 0.5, fall));
				rect = new Rect2(-w * 0.5, -h * 0.5, w, h);
			}
			let hairSnap = null;
			if (is_madeline) {
				hairSnap = this._updateAndDrawMadelineHair(f, candUsed, origin, rot, d, squash, w, rect, hairMode, is_hit);
			}
			if (is_madeline && f.state === Fighter.St.KICK && f.frame <= 14 && (f.frame % 2 === 0)) {
				const trail = this._madelineTrails.get(f);
				const gCol = hairMode === "pink" ? Color.fromHex("ff77a8") : Color.fromHex("38bdf8");
				const hairHex = hairMode === "pink" ? "#ff77a8" : "#38bdf8";
				trail.push({ origin, rot, d, squash, tex, rect, col: gCol, hairHex, hair: hairSnap, age: 0 });
				if (trail.length > 6) trail.shift();
			}
			const drawD = f.is_hollowknight() ? -d : d;
			this._applyTransform(origin, rot, new Vector2(moto ? drawD * MOTO_MIRA : drawD, squash));
			const mod_color = is_hit ? new Color(1.0, 0.35, 0.35, 1.0) : Color.WHITE;
			this._drawTextureRect(tex, rect, mod_color, is_madeline);
			this._resetTransform();
			this._draw_yose_shockwave(f, fx, fy);

			this._text(f.label, label_y, 16, c, fx - 30, 60);
			return;
		}

		// Procedural stick-figure fallback
		if (is_hit) c = new Color(1.0, 0.25, 0.25);
		const lw = 6.0;
		if (fall > 0.5 && f.on_ground) {
			this._drawCircle(new Vector2(fx - d * 58, fy - 13), 13, c);
			this._drawLine(new Vector2(fx - d * 44, fy - 10), new Vector2(fx - d * 6, fy - 10), c, lw, true);
			this._drawLine(new Vector2(fx - d * 6, fy - 10), new Vector2(fx + d * 30, fy - 4), c, lw, true);
			this._drawLine(new Vector2(fx - d * 6, fy - 10), new Vector2(fx + d * 26, fy - 16), c, lw, true);
			this._drawLine(new Vector2(fx - d * 38, fy - 10), new Vector2(fx - d * 18, fy - 24), c, lw, true);
			this._drawLine(new Vector2(fx - d * 38, fy - 10), new Vector2(fx - d * 24, fy - 2), c, lw, true);
			return;
		}

		let lean = 0.0;
		if (f.state === Fighter.St.HIT || f.state === Fighter.St.KO || f.state === Fighter.St.KNOCKDOWN) {
			lean = -d * 9.0;
		}

		const crouch_drop = (f.char_name.toUpperCase() === "ALBA" && f.crouching()) ? 55.0 : (f.crouching() ? 40.0 : 0.0);
		const head = new Vector2(fx + lean, fy - 98 + crouch_drop);
		const sh = new Vector2(fx + lean * 0.8, fy - 78 + crouch_drop);
		const hip = new Vector2(fx, fy - 46 + crouch_drop * 0.5);
		let foot_f = new Vector2(fx + d * 14, fy);
		let foot_b = new Vector2(fx - d * 14, fy);
		let hand_f = new Vector2(fx + d * 26, fy - 80 + crouch_drop);
		let hand_b = new Vector2(fx + d * 14, fy - 66 + crouch_drop);

		if (f.state === Fighter.St.WALK) {
			const s = Math.sin(f.anim);
			foot_f = new Vector2(fx + d * 14 + s * 16, fy - Math.max(0.0, s) * 8);
			foot_b = new Vector2(fx - d * 14 - s * 16, fy - Math.max(0.0, -s) * 8);
		} else if (f.state === Fighter.St.JUMP) {
			foot_f = new Vector2(fx + d * 18, fy - 6);
			foot_b = new Vector2(fx - d * 12, fy - 14);
		} else if (f.state === Fighter.St.PUNCH) {
			const dt = f.data();
			const e = f.atk_extension();
			if (f.stance === "up" || f.stance === "air_up") {
				hand_f = new Vector2(fx, fy + Number(dt.hy ?? -90.0) + Number(dt.hh ?? 26.0) * 0.5);
			} else if (f.stance === "down" || f.stance === "crouch" || f.stance === "air_down") {
				hand_f = new Vector2(fx, fy + Number(dt.hy ?? -34.0) + Number(dt.hh ?? 24.0) * 0.5);
			} else {
				hand_f = new Vector2(fx + d * lerp(18.0, Number(dt.reach ?? 60.0), e), fy + Number(dt.hy ?? -90.0) + Number(dt.hh ?? 26.0) * 0.5);
			}
		} else if (f.state === Fighter.St.KICK) {
			const dk = f.data();
			const e2 = f.atk_extension();
			if (f.stance === "up" || f.stance === "air_up") {
				foot_f = new Vector2(fx, fy + Number(dk.hy ?? -60.0) + Number(dk.hh ?? 28.0) * 0.5);
			} else if (f.stance === "down" || f.stance === "crouch" || f.stance === "air_down") {
				foot_f = new Vector2(fx, fy + Number(dk.hy ?? -22.0) + Number(dk.hh ?? 22.0) * 0.5);
			} else {
				foot_f = new Vector2(fx + d * lerp(26.0, Number(dk.reach ?? 80.0), e2), fy + Number(dk.hy ?? -60.0) + Number(dk.hh ?? 28.0) * 0.5);
			}
			foot_b = new Vector2(fx - d * 12, fy - (f.stance.startsWith("air") ? 14.0 : 0.0));
		} else if (f.state === Fighter.St.HIT) {
			hand_f = new Vector2(fx - d * 14, fy - 62);
			hand_b = new Vector2(fx - d * 24, fy - 74);
		}

		this._drawLine(hip, sh, c, lw, true);
		this._drawLine(hip, foot_b, c, lw, true);
		this._drawLine(hip, foot_f, c, lw, true);
		this._drawLine(sh, hand_b, c, lw, true);
		this._drawLine(sh, hand_f, c, lw, true);
		this._drawCircle(hand_f, 4.5, c);
		this._drawCircle(hand_b, 4.5, c);
		this._drawCircle(head, 13, c);
		this._drawCircle(head.add(new Vector2(d * 6, -2)), 2.5, Color.BLACK);

		this._text(f.label, label_y, 16, c, fx - 30, 60);
	}

	_draw_undertale() {
		const a = this.app;
		const u = a.undertale;
		if (!u || Object.keys(u).length === 0) return;

		const cfg = u.cfg;
		const owner = u.owner;
		const victim = u.victim;
		const box = u.box;
		const t = u.t;
		const cast = cfg.cast | 0;

		if (t < cast) {
			const k = t / cast;
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0, 0, 0, k), true);
			this._text(cfg.title, 230.0, 48, Color.fromHex("ff4d6d", 1.0 - k * 0.3));
			return;
		}

		const pt = t - cast;
		const grow = clamp(pt / 20.0, 0.0, 1.0);
		this._drawRect(new Rect2(0, 0, a.W, a.H), Color.BLACK, true);

		const cur = new Rect2(
			box.position.x + box.size.x * 0.5 * (1.0 - grow),
			box.position.y + box.size.y * 0.5 * (1.0 - grow),
			box.size.x * grow,
			box.size.y * grow
		);

		if (grow >= 1.0) {
			for (const p of u.projs) {
				if (p.warn > 0) {
					const pos = p.pos;
					const sz = p.size;
					let lane;
					if (Math.abs(p.vel.x) < 0.01) {
						lane = new Rect2(pos.x - sz.x * 0.5, box.position.y, sz.x, box.size.y);
					} else {
						lane = new Rect2(box.position.x, pos.y - sz.y * 0.5, box.size.x, sz.y);
					}
					const blink = 0.15 + 0.15 * (Math.floor(p.warn / 4) % 2 === 0 ? 1.0 : 0.0);
					this._drawRect(lane, new Color(1, 0.1, 0.1, blink), true);
				}
			}

			const tex = a._get_sprite(cfg.proj_sprite);
			for (const p of u.projs) {
				if (p.warn > 0) continue;
				const tsz = p.tsz;
				const col = new Color(1, 1, 1, p.hit ? 0.35 : 1.0);
				this._applyTransform(p.pos, p.rot, new Vector2(1, 1));
				if (tex) {
					this._drawTextureRect(tex, new Rect2(-tsz.x * 0.5, -tsz.y * 0.5, tsz.x, tsz.y), col);
				} else {
					this._drawRect(new Rect2(-tsz.x * 0.5, -tsz.y * 0.5, tsz.x, tsz.y), new Color(1, 1, 1, col.a), true);
				}
				this._resetTransform();
			}

			this._drawRect(new Rect2(0, 0, a.W, box.position.y), Color.BLACK, true);
			this._drawRect(new Rect2(0, box.end.y, a.W, a.H - box.end.y), Color.BLACK, true);
			this._drawRect(new Rect2(0, box.position.y, box.position.x, box.size.y), Color.BLACK, true);
			this._drawRect(new Rect2(box.end.x, box.position.y, a.W - box.end.x, box.size.y), Color.BLACK, true);
		}

		this._drawRect(cur, Color.WHITE, false, 4.0);

		const cn = owner.char_name.toLowerCase();
		const boss_path = cfg.boss_sprite || (cn === "dedin" ? "res://sprites/dedin/dedin_ultimate.png" : `res://sprites/${cn}/${cn}_idle.png`);
		let otex = a._get_sprite(boss_path);
		if (!otex) otex = a._get_sprite(`res://sprites/${cn}/${cn}_idle.png`);
		if (otex) {
			if (cn === "madeline") otex = this._composeMadelinePortraitCanvas(otex, "red");
			const oh = 125.0;
			const ow = this._texW(otex) * oh / this._texH(otex);
			const bx = a.W * 0.5 - ow * 0.5;
			const by = box.position.y - 14.0 - oh;
			this._drawTextureRect(otex, new Rect2(bx, by, ow, oh), Color.WHITE, cn === "madeline");
			this._drawRect(new Rect2(bx, by, ow, oh), Color.fromHex("ffd166", 0.6), false, 2.0);
		}

		if (grow < 1.0) return;

		const s = u.soul;
		const heart = (u.flash > 0 && Math.floor(u.flash / 3) % 2 === 0) ? Color.WHITE : Color.fromHex("ff1a1a");
		this._drawCircle(s.add(new Vector2(-4.5, -2.0)), 5.0, heart);
		this._drawCircle(s.add(new Vector2(4.5, -2.0)), 5.0, heart);
		this._drawPolygon([s.add(new Vector2(-9.0, 0.0)), s.add(new Vector2(9.0, 0.0)), s.add(new Vector2(0.0, 10.0))], heart);

		const left_s = Math.ceil((cfg.duration - pt) / 60.0);
		this._text(`${victim.label}   ${Math.floor(victim.damage_percent)}%     (+${Math.floor(cfg.hit_damage ?? 10.0)}% por cada golpe)     ${Math.max(left_s, 0)}s`,
			box.end.y + 30.0, 18, Color.fromHex("ffd166"));
	}

	_draw_carnaval() {
		const a = this.app;
		const u = a.carnaval;
		if (!u || Object.keys(u).length === 0) return;

		const cfg = u.cfg;
		const owner = u.owner;
		const victim = u.victim;
		const t = u.t | 0;
		const cast = (cfg.cast | 0) || 42;
		const ground_y = 485.0;

		const brGreen = Color.fromHex("009c3b");
		const brGold = Color.fromHex("ffdf00");
		const brBlue = Color.fromHex("002776");
		const brPink = Color.fromHex("ff2e88");
		const brCyan = Color.fromHex("00e5ff");

		if (t < cast) {
			const k = clamp(t / cast, 0.0, 1.0);
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0.06, 0.02, 0.14, k * 0.92), true);
			// Festive curtain rays in Brazil colors
			for (let i = 0; i < 6; i++) {
				const ang = -0.5 + i * 0.2 + Math.sin(t * 0.12) * 0.05;
				const col = [brGreen, brGold, brPink, brCyan, brGold, brGreen][i].withAlpha(0.22 * k);
				const bx = a.W * 0.5 + Math.sin(ang) * 700.0;
				this._drawPolygon([
					new Vector2(a.W * 0.5, a.H * 0.5),
					new Vector2(bx - 60, 0),
					new Vector2(bx + 60, 0),
				], col);
			}
			this._text("¡CUCHAO FUAO PIÑAO!", 275.0, 56, brGold.withAlpha(clamp(k * 1.4, 0.0, 1.0)));
			this._text("CARNAVAL DE SÃO PAULO · BRASIL", 325.0, 24, brGreen.withAlpha(clamp(k * 1.3, 0.0, 1.0)));
			this._text(`¡SALTA LAS ${u.total_parades} CARROZAS!  (+60% DAÑO SI TE TOCA)`, 368.0, 18, brPink.withAlpha(clamp(k * 1.2, 0.0, 1.0)));
			return;
		}

		const ctx = this.ctx;
		// Night sky of São Paulo
		const skyGrad = ctx.createLinearGradient(0, 0, 0, ground_y);
		skyGrad.addColorStop(0.0, "#10062d");
		skyGrad.addColorStop(0.55, "#360d54");
		skyGrad.addColorStop(1.0, "#8d2458");
		ctx.fillStyle = skyGrad;
		ctx.fillRect(0, 0, a.W, ground_y);

		// Twinkling stars
		for (let i = 0; i < 36; i++) {
			const sx = ((i * 197 + 43) % 1120) + 16;
			const sy = ((i * 89 + 19) % 210) + 18;
			const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.07 + i * 1.3));
			this._drawCircle(new Vector2(sx, sy), (i % 3 === 0 ? 2.2 : 1.3), Color.WHITE.withAlpha(tw));
		}

		// Carnival fireworks in the sky
		const fwCols = [brGold, brGreen, brPink, brCyan];
		for (let f = 0; f < 3; f++) {
			const cycle = (t + f * 37) % 90;
			const prog = cycle / 90.0;
			const fx = 210.0 + f * 360.0 + ((Math.floor((t + f * 37) / 90) * 73) % 90) - 45.0;
			const fy = 115.0 + ((f * 47) % 75);
			const fcol = fwCols[(f + Math.floor((t + f * 37) / 90)) % fwCols.length];
			const rad = 10.0 + prog * 68.0;
			const alpha = clamp(1.0 - prog, 0.0, 1.0) * 0.75;
			for (let sp = 0; sp < 10; sp++) {
				const ang = sp * (TAU / 10.0) + f * 0.3;
				const p1 = new Vector2(fx + Math.cos(ang) * (rad * 0.45), fy + Math.sin(ang) * (rad * 0.45));
				const p2 = new Vector2(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
				this._drawLine(p1, p2, fcol.withAlpha(alpha), 2.5, true);
			}
		}

		// Sweeping spotlights from the Sambódromo
		for (let s = 0; s < 4; s++) {
			const baseX = 180.0 + s * 265.0;
			const sway = Math.sin(t * 0.04 + s * 1.4) * 180.0;
			const scol = [brGreen, brGold, brCyan, brPink][s].withAlpha(0.11);
			this._drawPolygon([
				new Vector2(baseX - 18, 360),
				new Vector2(baseX + 18, 360),
				new Vector2(baseX + sway + 95, 0),
				new Vector2(baseX + sway - 95, 0),
			], scol);
		}

		// São Paulo skyline silhouette
		const buildings = [
			[35, 110, 54], [95, 150, 62], [170, 95, 48], [235, 175, 68],
			[320, 120, 52], [390, 145, 58], [710, 155, 60], [785, 115, 50],
			[850, 180, 72], [935, 130, 56], [1005, 160, 64], [1078, 105, 54],
		];
		for (const [bx, bh, bw] of buildings) {
			this._drawRect(new Rect2(bx, 355 - bh, bw, bh), Color.fromHex("160b34", 0.92), true);
			for (let wy = 355 - bh + 12; wy < 340; wy += 18) {
				for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
					if ((wx + wy) % 3 !== 0) {
						this._drawRect(new Rect2(wx, wy, 6, 8), brGold.withAlpha(0.28), true);
					}
				}
			}
		}

		// Sambódromo grandstands & cheering crowd
		this._drawRect(new Rect2(0, 350, a.W, 135), Color.fromHex("1e113d"), true);
		this._drawRect(new Rect2(0, 350, a.W, 6), brGold, true);
		// Iconic Sambódromo arch in center
		this._drawArc(new Vector2(a.W * 0.5, 355), 145.0, PI, TAU, Color.fromHex("e6e6fa", 0.85), 10.0);
		this._drawArc(new Vector2(a.W * 0.5, 355), 134.0, PI, TAU, brGreen.withAlpha(0.7), 4.0);
		this._drawString(new Vector2(a.W * 0.5 - 110, 290), "SAMBÓDROMO", "center", 220, 14, brGold.withAlpha(0.9));

		const crowdCols = [brGreen, brGold, brBlue, brPink, Color.WHITE, brCyan];
		for (let row = 0; row < 4; row++) {
			const cyBase = 374 + row * 24;
			this._drawLine(new Vector2(0, cyBase + 10), new Vector2(a.W, cyBase + 10), Color.fromHex("2c1b54"), 3.0);
			for (let cx = 18 + (row % 2) * 14; cx < a.W - 12; cx += 28) {
				const bounce = Math.abs(Math.sin(t * 0.22 + cx * 0.09 + row)) * 5.0;
				const col = crowdCols[(cx + row * 3) % crowdCols.length];
				this._drawCircle(new Vector2(cx, cyBase - bounce), 5.5, col.withAlpha(0.85));
			}
		}

		// Overhead Brazilian carnival string flags
		const sagY = 148.0;
		for (let bx = 0; bx < a.W; bx += 38) {
			const mid = Math.sin((bx / a.W) * PI) * 26.0;
			const fy = sagY + mid + Math.sin(t * 0.1 + bx * 0.05) * 2.0;
			const col = [brGreen, brGold, brBlue, brPink][((bx / 38) | 0) % 4];
			this._drawPolygon([
				new Vector2(bx, fy),
				new Vector2(bx + 26, fy + 2),
				new Vector2(bx + 13, fy + 24),
			], col.withAlpha(0.9));
		}

		// Sambódromo road surface
		this._drawRect(new Rect2(0, ground_y - 10, a.W, 10), brGreen, true);
		this._drawRect(new Rect2(0, ground_y - 4, a.W, 4), brGold, true);
		this._drawRect(new Rect2(0, ground_y, a.W, a.H - ground_y), Color.fromHex("1d1c2b"), true);
		const scroll = (t * 8.0) % 90.0;
		for (let lx = -scroll; lx < a.W + 90; lx += 90) {
			this._drawRect(new Rect2(lx, ground_y + 26, 48, 6), brGold.withAlpha(0.55), true);
		}

		// Confetti drifting across the scene
		for (let i = 0; i < 36; i++) {
			const cx = ((i * 173 + t * (1.2 + (i % 3) * 0.5)) % (a.W + 40)) - 20;
			const cy = ((i * 97 + t * (1.8 + (i % 4) * 0.45)) % (ground_y + 20));
			const col = [brGreen, brGold, brPink, brCyan, Color.WHITE][i % 5].withAlpha(0.85);
			const w = 6 + (i % 4) * 2;
			this._drawRect(new Rect2(cx, cy, w, 4), col, true);
		}

		// Incoming parade warning on right edge
		for (const p of u.parades) {
			if (p.warn > 0) {
				const blink = Math.floor(p.warn / 4) % 2 === 0;
				const wy = ground_y - p.h * 0.55;
				const warnCol = blink ? brGold : brPink;
				this._drawCircle(new Vector2(a.W - 44, wy), 22.0, warnCol.withAlpha(0.88));
				this._drawArc(new Vector2(a.W - 44, wy), 24.0, 0.0, TAU, Color.WHITE, 2.5);
				this._drawString(new Vector2(a.W - 44, wy + 7), "!", "center", 0, 24, Color.BLACK);
				this._drawString(new Vector2(a.W - 80, wy - 28), "CARROZA", "center", 72, 11, warnCol);
			}
		}

		// Draw active carnival parades
		for (const p of u.parades) {
			if (p.warn > 0) continue;
			this._draw_carnaval_parade(p, ground_y, t);
		}

		// Draw victim fighter on the avenue
		this._draw_carnaval_victim(u, victim, ground_y, t);

		if (a.debug_boxes) {
			const k = victim.body_scale();
			const vrect = new Rect2(u.px - 15.0 * k, u.py - 68.0 * k, 30.0 * k, 68.0 * k);
			this._drawRect(vrect, new Color(0, 1, 0), false, 2.0);
			for (const p of u.parades) {
				if (p.warn > 0) continue;
				const pw = p.w * 0.84;
				const ph = p.h * 0.84;
				this._drawRect(new Rect2(p.x - pw * 0.5, ground_y - ph, pw, ph), new Color(1, 0, 0), false, 2.0);
			}
		}

		// Top-left YOSERYAGO MC portrait + catchphrase
		const ocn = owner.char_name.toLowerCase();
		const otex = a._get_sprite(`res://sprites/${ocn}/${ocn}_portrait.png`) || a._get_sprite(`res://sprites/${ocn}/${ocn}_idle.png`);
		const mcBox = new Rect2(22.0, 16.0, 68.0, 68.0);
		this._draw_glass_panel(mcBox, brGold, new Color(0.05, 0.14, 0.08, 0.9), true);
		if (otex) {
			const pad = 6.0;
			const maxS = 56.0;
			const tw = this._texW(otex);
			const th = this._texH(otex);
			const sc = Math.min(maxS / tw, maxS / th);
			const dw = tw * sc;
			const dh = th * sc;
			this._drawTextureRect(otex, new Rect2(mcBox.position.x + (68 - dw) * 0.5, mcBox.position.y + (68 - dh) * 0.5, dw, dh));
		}
		this._drawString(new Vector2(102.0, 42.0), "¡CUCHAO FUAO PIÑAO!", "left", 380, 24, brGold);
		this._drawString(new Vector2(102.0, 64.0), "CARNAVAL DE SÃO PAULO · BRASIL", "left", 380, 14, brCyan);

		// Top-right parade counter
		const cntBox = new Rect2(a.W - 252.0, 16.0, 230.0, 56.0);
		this._draw_glass_panel(cntBox, brGreen, new Color(0.05, 0.12, 0.08, 0.9), true);
		const shown = Math.min(u.total_parades, u.passed + u.parades.filter((p) => p.warn === 0).length);
		this._drawString(new Vector2(cntBox.position.x, 40.0), `CARROZAS: ${shown} / ${u.total_parades}`, "center", cntBox.size.x, 18, brGold);
		this._drawString(new Vector2(cntBox.position.x, 60.0), "ESQUIVA SALTANDO", "center", cntBox.size.x, 12, Color.WHITE.withAlpha(0.85));

		// Bottom-center cue between the two Smash HUD panels
		const cueCol = u.flash > 0 && Math.floor(u.flash / 3) % 2 === 0 ? brPink : brGold;
		this._text("SALTA LAS CARROZAS  ·  [SALTO / ↑]", 565.0, 16, Color.WHITE, 385.0, 382.0);
		this._text(`¡CADA GOLPE DA +${Math.floor(cfg.hit_damage ?? 60.0)}% DAÑO!`, 592.0, 15, cueCol, 385.0, 382.0);
	}

	_draw_carnaval_parade(p, ground_y, t) {
		const brGreen = Color.fromHex("009c3b");
		const brGold = Color.fromHex("ffdf00");
		const brBlue = Color.fromHex("002776");
		const brPink = Color.fromHex("ff2e88");
		const brCyan = Color.fromHex("00e5ff");
		const alpha = p.hit ? 0.45 : 1.0;

		const bob = Math.sin(t * 0.25 + p.phase) * 3.0;
		const left = p.x - p.w * 0.5;
		const right = p.x + p.w * 0.5;
		const baseY = ground_y - 10.0;
		const topY = ground_y - p.h + bob;

		// Festive base platform with Brazil stripes
		const deckH = 22.0;
		this._drawRect(new Rect2(left, baseY - deckH + bob * 0.5, p.w, deckH), brGreen.withAlpha(alpha), true);
		this._drawRect(new Rect2(left, baseY - deckH + 6 + bob * 0.5, p.w, 6), brGold.withAlpha(alpha), true);
		this._drawRect(new Rect2(left, baseY - deckH + bob * 0.5, p.w, deckH), Color.WHITE.withAlpha(0.55 * alpha), false, 2.0);

		if (p.style === 0) {
			// Carroza Samba: rainbow feather plumes + golden crown
			const plumeCols = [brPink, brGold, brCyan, brGreen, brPink];
			for (let f = 0; f < 5; f++) {
				const fx = p.x + (f - 2) * 18.0;
				const sway = Math.sin(t * 0.2 + f + p.phase) * 4.0;
				this._drawPolygon([
					new Vector2(fx - 10, baseY - deckH + 2),
					new Vector2(fx + 10, baseY - deckH + 2),
					new Vector2(fx + sway, topY - 4),
				], plumeCols[f].withAlpha(alpha));
			}
			this._drawRect(new Rect2(p.x - 28, baseY - deckH - 18 + bob * 0.7, 56, 20), brBlue.withAlpha(alpha), true);
			this._drawString(new Vector2(p.x - 28, baseY - deckH - 3 + bob * 0.7), "SAMBA", "center", 56, 11, brGold.withAlpha(alpha));
		} else if (p.style === 1) {
			// Tambor Gigante (Surdo brasileiro)
			const r = Math.min(p.w, p.h) * 0.38;
			const cy = baseY - deckH - r * 0.65 + bob;
			this._drawCircle(new Vector2(p.x, cy), r, brGold.withAlpha(alpha));
			this._drawCircle(new Vector2(p.x, cy), r * 0.78, Color.WHITE.withAlpha(alpha));
			this._drawArc(new Vector2(p.x, cy), r, 0.0, TAU, brGreen.withAlpha(alpha), 5.0);
			const beat = Math.sin(t * 0.4 + p.phase) * 6.0;
			this._drawLine(new Vector2(p.x - r * 0.8, cy - r * 0.7 + beat), new Vector2(p.x - 6, cy), brPink.withAlpha(alpha), 4.0, true);
			this._drawLine(new Vector2(p.x + r * 0.8, cy - r * 0.7 - beat), new Vector2(p.x + 6, cy), brCyan.withAlpha(alpha), 4.0, true);
		} else if (p.style === 2) {
			// Tucán / Dragón Tropical float
			this._drawRect(new Rect2(left + 14, topY + 14, p.w - 36, p.h - deckH - 22), brBlue.withAlpha(alpha), true);
			this._drawPolygon([
				new Vector2(left + 16, topY + 18),
				new Vector2(left - 12, topY + 32),
				new Vector2(left + 16, topY + 42),
			], brGold.withAlpha(alpha));
			this._drawCircle(new Vector2(left + 26, topY + 24), 5.0, Color.WHITE.withAlpha(alpha));
			this._drawCircle(new Vector2(left + 25, topY + 24), 2.5, Color.BLACK.withAlpha(alpha));
			for (let c = 0; c < 4; c++) {
				this._drawCircle(new Vector2(left + 44 + c * 20, topY + 12 + (c % 2) * 5), 11.0, [brPink, brGold, brGreen, brCyan][c].withAlpha(alpha));
			}
		} else {
			// Comparsa Plumas / Carnival Mask
			this._drawCircle(new Vector2(p.x, topY + 26), 24.0, brPink.withAlpha(alpha));
			this._drawCircle(new Vector2(p.x - 10, topY + 24), 7.0, brGold.withAlpha(alpha));
			this._drawCircle(new Vector2(p.x + 10, topY + 24), 7.0, brGold.withAlpha(alpha));
			this._drawCircle(new Vector2(p.x - 10, topY + 24), 3.5, Color.BLACK.withAlpha(alpha));
			this._drawCircle(new Vector2(p.x + 10, topY + 24), 3.5, Color.BLACK.withAlpha(alpha));
			for (let f = -2; f <= 2; f++) {
				this._drawLine(
					new Vector2(p.x, topY + 12),
					new Vector2(p.x + f * 18, topY - 12 + Math.abs(f) * 4),
					(f % 2 === 0 ? brCyan : brGold).withAlpha(alpha), 5.0, true
				);
			}
		}

		// Spinning carnival wheels
		for (const wx of [left + 20, right - 20]) {
			const wy = ground_y - 10.0;
			this._drawCircle(new Vector2(wx, wy), 11.0, Color.fromHex("111111").withAlpha(alpha));
			this._drawCircle(new Vector2(wx, wy), 6.0, brGold.withAlpha(alpha));
			const ang = -t * 0.35;
			this._drawLine(
				new Vector2(wx + Math.cos(ang) * 9, wy + Math.sin(ang) * 9),
				new Vector2(wx - Math.cos(ang) * 9, wy - Math.sin(ang) * 9),
				brPink.withAlpha(alpha), 2.5
			);
		}
	}

	_draw_carnaval_victim(u, victim, ground_y, t) {
		const a = this.app;
		const px = u.px;
		const py = u.py;
		const d = u.facing >= 0 ? 1 : -1;
		const bs = victim.body_scale();
		const is_madeline = victim.is_madeline();
		const is_yose = victim.is_yoseryago();

		// Ground shadow shrinks as player jumps higher
		const heightAbove = Math.max(0.0, ground_y - py);
		const shScale = clamp(1.0 - heightAbove / 220.0, 0.35, 1.0);
		this._drawLine(
			new Vector2(px - 22 * bs * shScale, ground_y + 4),
			new Vector2(px + 22 * bs * shScale, ground_y + 4),
			new Color(0, 0, 0, 0.5 * shScale), 6.0, true
		);

		const blinkOut = u.invuln > 0 && Math.floor(u.invuln / 3) % 2 === 1;
		const is_hit = u.flash > 0;
		const char_file = victim.char_name.toLowerCase();
		const pose = is_hit ? "hit" : (!u.on_ground ? "jump" : (Math.abs(u.vx) > 0.2 ? ((Math.floor(t / 6) % 2 === 0) ? "walking_1" : "walking_2") : "idle"));
		let tex = a._get_sprite(`res://sprites/${char_file}/${char_file}_${pose}.png`);
		if (!tex) tex = a._get_sprite(`res://sprites/${char_file}/${char_file}_idle.png`);

		if (tex) {
			const h = is_madeline ? 58.0 : (is_yose ? 150.0 * bs : 108.0);
			const w = this._texW(tex) * (h / this._texH(tex));
			const mod = is_hit ? new Color(1.0, 0.3, 0.3, 1.0) : (blinkOut ? new Color(1, 1, 1, 0.45) : Color.WHITE);
			const origin = new Vector2(px, py);
			const rect = new Rect2(-w * 0.5, -h, w, h);
			if (is_madeline) {
				const hairMode = victim.buff_timer > 0 ? "pink" : ((victim.dash_charges | 0) <= 0 ? "cyan" : "red");
				// Usar pelo estático aquí: fiable en modo pantalla (carnaval) y sin depender del estado world/screen.
				this._drawMadelineStaticHair(origin, d, w, h, pose, hairMode, is_hit, 0.0, 1.0);
			}
			this._applyTransform(origin, 0.0, new Vector2(d, 1.0));
			this._drawTextureRect(tex, rect, mod, is_madeline);
			this._resetTransform();
		} else {
			const col = is_hit ? Color.fromHex("ff3333") : victim.color;
			this._drawCircle(new Vector2(px, py - 58), 12, col);
			this._drawLine(new Vector2(px, py - 46), new Vector2(px, py - 16), col, 5.0, true);
			this._drawLine(new Vector2(px, py - 16), new Vector2(px - 10, py), col, 5.0, true);
			this._drawLine(new Vector2(px, py - 16), new Vector2(px + 10, py), col, 5.0, true);
		}

		const labelY = is_madeline ? py - 74.0 : py - 118.0 * bs;
		this._text(victim.label, labelY, 15, victim.color, px - 30.0, 60.0);
	}

	_draw_trans_flag(pos, sc, t, phase, dir) {
		const fw = 75.0 * sc;
		const fh = 48.0 * sc;
		const stripe_h = fh / 5.0;
		const trans_colors = [
			Color.fromHex("5bcefa"), Color.fromHex("f5a9b8"), Color.fromHex("ffffff"), Color.fromHex("f5a9b8"), Color.fromHex("5bcefa"),
		];
		const pole_top = new Vector2(pos.x, pos.y - 6.0 * sc);
		const pole_bot = new Vector2(pos.x, pos.y + fh + 20.0 * sc);
		this._drawLine(pole_top, pole_bot, Color.fromHex("e0e0e0"), 3.0 * sc);
		this._drawCircle(pole_top, 4.0 * sc, Color.fromHex("ffd166"));

		const segments = 6;
		const seg_w = fw / segments;
		for (let s = 0; s < 5; s++) {
			const c = trans_colors[s];
			const sy = pos.y + s * stripe_h;
			for (let seg = 0; seg < segments; seg++) {
				const x1 = pos.x + seg * seg_w * dir;
				const x2 = pos.x + (seg + 1) * seg_w * dir;
				const wave1 = Math.sin(t * 0.25 + seg * 0.6 + phase) * 5.0 * sc;
				const wave2 = Math.sin(t * 0.25 + (seg + 1) * 0.6 + phase) * 5.0 * sc;
				this._drawPolygon([
					new Vector2(x1, sy + wave1),
					new Vector2(x2, sy + wave2),
					new Vector2(x2, sy + stripe_h + wave2),
					new Vector2(x1, sy + stripe_h + wave1),
				], c);
			}
		}
	}

	_draw_speech_balloon(pos, text, sc, rot, dir) {
		const bw = (text === "LUCAS" ? 110.0 : (text.length > 8 ? 160.0 : 140.0)) * sc;
		const bh = 36.0 * sc;
		const r = new Rect2(-bw * 0.5, -bh * 0.5, bw, bh);

		this._applyTransform(pos, rot, new Vector2(1, 1));
		const shadow_r = r.grow(2.0);
		shadow_r.position.x += 3.0;
		shadow_r.position.y += 3.0;
		this._drawRect(shadow_r, new Color(0, 0, 0, 0.4), true);

		this._drawRect(r, Color.WHITE, true);
		const border_col = text === "LUCAS"
			? Color.fromHex("5bcefa")
			: ((text.includes("SECADORA") || text.includes("DESIERTO") || text.includes("CALOR"))
				? Color.fromHex("ffd166")
				: Color.fromHex("f5a9b8"));
		this._drawRect(r, Color.BLACK, false, 2.5 * sc);
		this._drawRect(r.grow(-2.0), border_col, false, 1.5 * sc);

		this._drawPolygon([
			new Vector2(-10.0 * dir * sc, bh * 0.5 - 1.0),
			new Vector2(10.0 * dir * sc, bh * 0.5 - 1.0),
			new Vector2(-22.0 * dir * sc, bh * 0.5 + 14.0 * sc),
		], Color.WHITE);
		this._drawPolyline([
			new Vector2(-10.0 * dir * sc, bh * 0.5),
			new Vector2(-22.0 * dir * sc, bh * 0.5 + 14.0 * sc),
			new Vector2(10.0 * dir * sc, bh * 0.5),
		], Color.BLACK, 2.0 * sc);

		const font_size = Math.round((text.length > 10 ? 14.0 : 17.0) * sc);
		this._drawString(new Vector2(-bw * 0.5, 6.0 * sc), text, "center", bw, font_size, Color.BLACK);
		this._resetTransform();
	}

	_draw_trans_beam(ox, dir, reach, beam_t, u) {
		const a = this.app;
		const owner = u.owner;
		const oy = Number(u.origin_y ?? owner.y);
		const beam_origin = new Vector2(ox + dir * 30.0, oy - 62.0);
		const cn = owner.char_name.toLowerCase();

		const col_blue = Color.fromHex("5bcefa");
		const col_pink = Color.fromHex("f5a9b8");
		const col_white = Color.fromHex("ffffff");
		const trans_cols = [col_blue, col_pink, col_white, col_pink, col_blue];

		let rtex_fire = a._get_sprite(`res://sprites/${cn}/${cn}_punch.png`);
		if (!rtex_fire) rtex_fire = a._get_sprite(`res://sprites/${cn}/${cn}_idle.png`);

		this._drawCircle(new Vector2(ox, oy - 60.0), 60.0, col_blue.withAlpha(0.35));
		this._drawCircle(new Vector2(ox, oy - 60.0), 42.0, col_pink.withAlpha(0.45));

		if (rtex_fire) {
			const rh = 125.0;
			const rw = rtex_fire.naturalWidth * rh / rtex_fire.naturalHeight;
			this._applyTransform(new Vector2(ox, oy), 0.0, new Vector2(dir, 1.0));
			this._drawTextureRect(rtex_fire, new Rect2(-rw * 0.5, -rh, rw, rh));
			this._resetTransform();
		} else {
			this._drawCircle(new Vector2(ox, oy - 70.0), 14.0, col_blue);
			this._drawLine(new Vector2(ox, oy - 56.0), new Vector2(ox, oy - 20.0), col_blue, 6.0, true);
		}

		const full_thick = 62.0 + Math.sin(beam_t * 0.6) * 10.0;
		const band_h = full_thick / 5.0;
		const target_x = beam_origin.x + dir * reach;

		const glow_poly = [
			new Vector2(beam_origin.x, beam_origin.y - full_thick * 0.8),
			new Vector2(target_x, beam_origin.y - full_thick * 0.95),
			new Vector2(target_x, beam_origin.y + full_thick * 0.95),
			new Vector2(beam_origin.x, beam_origin.y + full_thick * 0.8),
		];
		this._drawPolygon(glow_poly, col_blue.withAlpha(0.3));
		this._drawPolygon(glow_poly, col_pink.withAlpha(0.25));

		const segments = 8;
		const seg_w = reach / segments;
		for (let b = 0; b < 5; b++) {
			const c = trans_cols[b];
			const y_top_base = beam_origin.y - full_thick * 0.5 + b * band_h;
			for (let s = 0; s < segments; s++) {
				const x1 = beam_origin.x + s * seg_w * dir;
				const x2 = beam_origin.x + (s + 1) * seg_w * dir;
				const w1 = Math.sin(beam_t * 0.5 + s * 0.7) * 4.0;
				const w2 = Math.sin(beam_t * 0.5 + (s + 1) * 0.7) * 4.0;
				this._drawPolygon([
					new Vector2(x1, y_top_base + w1),
					new Vector2(x2, y_top_base + w2),
					new Vector2(x2, y_top_base + band_h + w2),
					new Vector2(x1, y_top_base + band_h + w1),
				], c);
			}
		}

		this._drawLine(beam_origin, new Vector2(target_x, beam_origin.y), Color.WHITE, band_h * 1.3, true);
		this._drawCircle(beam_origin, 30.0 + Math.sin(beam_t * 0.8) * 5.0, col_blue.withAlpha(0.65));
		this._drawCircle(beam_origin, 20.0, col_pink.withAlpha(0.85));
		this._drawCircle(beam_origin, 11.0, Color.WHITE);

		const tip = new Vector2(target_x, beam_origin.y);
		this._drawCircle(tip, 34.0 + Math.cos(beam_t * 0.8) * 8.0, col_pink.withAlpha(0.65));
		this._drawCircle(tip, 22.0, col_blue.withAlpha(0.75));
		this._drawCircle(tip, 12.0, Color.WHITE);

		for (let i = 0; i < 4; i++) {
			const start_p = beam_origin.add(new Vector2(dir * (i * 35.0), Math.sin(beam_t * 0.4 + i) * 12.0));
			const mid_p = start_p.add(new Vector2(dir * 18.0, ((i % 2) * 2 - 1) * 18.0));
			const end_p = start_p.add(new Vector2(dir * 35.0, -((i % 2) * 2 - 1) * 10.0));
			const bolt_col = i % 2 === 0 ? col_pink : col_blue;
			this._drawPolyline([start_p, mid_p, end_p], bolt_col, 2.5);
		}

		for (const flag of u.flags || []) {
			const fx = beam_origin.x + dir * Number(flag.dist);
			const fy = oy - Number(flag.yj);
			this._draw_trans_flag(new Vector2(fx, fy), Number(flag.sc), beam_t, Number(flag.ph), dir);
		}

		for (const balloon of u.balloons || []) {
			const bx = beam_origin.x + dir * Number(balloon.dist);
			const by = oy - Number(balloon.yj) - Math.sin(beam_t * 0.3 + Number(balloon.ph)) * 6.0;
			this._draw_speech_balloon(new Vector2(bx, by), balloon.word, Number(balloon.sc), Number(balloon.rot), dir);
		}
	}

	_draw_ultimates() {
		const a = this.app;
		for (const u of a.ultimates_live) {
			const cfg = u.cfg;
			const owner = u.owner;
			const t = u.t;
			const cast = cfg.cast | 0;
			const kind = u.kind || "stampede";
			const d = u.dir;
			const front = Number(u.front ?? 0.0);

			if (kind === "daria_moto_proj") {
				const mtex = a._get_sprite("res://sprites/daria/daria_moto.png");
				if (mtex) {
					const mh = 70.0;
					const mw = this._texW(mtex) * mh / this._texH(mtex);
					this._applyTransform(new Vector2(Number(u.x), Number(u.y)), 0.0, new Vector2(d * MOTO_MIRA, 1.0));
					this._drawTextureRect(mtex, new Rect2(-mw * 0.5, -mh * 0.5, mw, mh));
					this._resetTransform();
				}
				continue;
			}

			if (kind === "fraga_hadouken") {
				const hp = new Vector2(Number(u.x), Number(u.y));
				const htex = a._get_sprite("res://sprites/fraga/hadouken.png");
				if (htex) {
					const hh = Number(cfg.sprite_h ?? 64.0);
					const hw = htex.naturalWidth * hh / htex.naturalHeight;
					this._applyTransform(hp, 0.0, new Vector2(d, 1.0));
					this._drawTextureRect(htex, new Rect2(-hw * 0.5, -hh * 0.5, hw, hh));
					this._resetTransform();
				}
				continue;
			}

			if (t < cast) {
				const k = t / cast;
				if (kind === "desert_dryer") {
					this._drawCircle(new Vector2(u.home, 600.0 - 60.0), 30.0 + 100.0 * k, Color.fromHex("ff8c42", 0.45 * (1.0 - k)));
					this._drawCircle(new Vector2(u.home, 600.0 - 60.0), 20.0 + 70.0 * k, Color.fromHex("ffd166", 0.55 * (1.0 - k)));
					this._drawCircle(new Vector2(u.home, 600.0 - 60.0), 10.0 + 45.0 * k, Color.fromHex("ffffff", 0.8 * (1.0 - k)));
					const pcn = owner.char_name.toLowerCase();
					const ptex = a._get_sprite(`res://sprites/${pcn}/${pcn}_idle.png`);
					if (ptex) {
						const ph = 125.0;
						const pw = ptex.naturalWidth * ph / ptex.naturalHeight;
						this._applyTransform(new Vector2(owner.x, owner.y), 0.0, new Vector2(d, 1.0));
						this._drawTextureRect(ptex, new Rect2(-pw * 0.5, -ph, pw, ph));
						this._resetTransform();
					}
					this._stext(cfg.title, 230, 52, Color.fromHex("ffd166", 1.0 - k * 0.3));
					this._stext("¡BIENVENIDOS AL DESIERTO ARDIENTE!", 275, 18, Color.fromHex("ff8c42", 1.0 - k * 0.4));
				} else if (kind === "trans_beam") {
					const ox = Number(u.origin_x);
					const oy = Number(u.origin_y ?? owner.y);
					const beam_origin = new Vector2(ox + d * 30.0, oy - 62.0);
					this._drawCircle(beam_origin, 45.0 * (1.0 - k * 0.5), Color.fromHex("5bcefa", 0.4 * k));
					this._drawCircle(beam_origin, 30.0 * (1.0 - k * 0.5), Color.fromHex("f5a9b8", 0.55 * k));
					this._drawCircle(beam_origin, 15.0 * (1.0 - k * 0.5), Color.fromHex("ffffff", 0.85 * k));
					const ring_r = 60.0 * (1.0 - ((t * 0.1) % 1.0));
					this._drawArc(beam_origin, ring_r, 0.0, TAU, Color.fromHex("5bcefa"), 2.5);
					this._drawArc(beam_origin, ring_r * 0.7, 0.0, TAU, Color.fromHex("f5a9b8"), 2.5);

					const cn = owner.char_name.toLowerCase();
					let rtex = a._get_sprite(`res://sprites/${cn}/${cn}_punch.png`);
					if (!rtex) rtex = a._get_sprite(`res://sprites/${cn}/${cn}_idle.png`);
					if (rtex) {
						const rh = 125.0;
						const rw = rtex.naturalWidth * rh / rtex.naturalHeight;
						this._applyTransform(new Vector2(ox, oy), 0.0, new Vector2(d, 1.0));
						this._drawTextureRect(rtex, new Rect2(-rw * 0.5, -rh, rw, rh));
						this._resetTransform();
					} else {
						this._drawCircle(new Vector2(ox, oy - 70.0), 14.0, Color.fromHex("5bcefa"));
						this._drawLine(new Vector2(ox, oy - 56.0), new Vector2(ox, oy - 20.0), Color.fromHex("5bcefa"), 6.0, true);
					}
					this._stext(cfg.title, 230, 48, Color.fromHex("5bcefa", 1.0 - k * 0.3));
					this._stext("¡RAYO A QUEMARROPA!", 275, 18, Color.fromHex("f5a9b8", 1.0 - k * 0.4));
				} else if (kind === "duel_1v1") {
					this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0, 0, 0, k * 0.85), true);
					this._stext(cfg.title, 220, 72, Color.fromHex("ff4d6d", k));
					this._stext("¡PUJU LLAMA AL DUELO FINAL!", 300, 28, Color.fromHex("ffd166", k * 0.9));
				} else if (kind === "celeste_feather") {
					const cx = Number(u.home ?? owner.x);
					const cy = Number(u.home_y ?? owner.y) - 28.0;
					this._drawCircle(new Vector2(cx, cy), 18.0 + 45.0 * k, Color.fromHex("ffd166", 0.38 * (1.0 - k * 0.4)));
					this._drawCircle(new Vector2(cx, cy), 10.0 + 30.0 * k, Color.fromHex("ff77a8", 0.48 * (1.0 - k * 0.3)));
					for (let fi = 0; fi < 6; fi++) {
						const ang = t * 0.25 + fi * (TAU / 6.0);
						const rad = 32.0 * (1.0 - k * 0.35);
						const fp = new Vector2(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
						this._drawCircle(fp, 4.0, fi % 2 === 0 ? Color.fromHex("ffd166") : Color.fromHex("ff77a8"));
					}
					const mJump = a._get_sprite("res://sprites/madeline/madeline_jump.png");
					const mtex = mJump || a._get_sprite("res://sprites/madeline/madeline_idle.png");
					if (mtex) {
						const mh = 60.0;
						const mw = this._texW(mtex) * mh / this._texH(mtex);
						const lift = Math.sin(k * PI) * 14.0;
						const mOrigin = new Vector2(cx, Number(u.home_y ?? owner.y) - lift);
						this._drawMadelineStaticHair(mOrigin, d, mw, mh, mJump ? "jump" : "idle", "pink");
						this._applyTransform(mOrigin, 0.0, new Vector2(d, 1.0));
						this._drawTextureRect(mtex, new Rect2(-mw * 0.5, -mh, mw, mh), Color.WHITE, true);
						this._resetTransform();
					}
					this._stext(cfg.title, 225, 48, Color.fromHex("ffd166", 1.0 - k * 0.25));
					this._stext("¡DOBLE DASH · VELOCIDAD · PODER CELESTE!", 270, 18, Color.fromHex("ff77a8", 1.0 - k * 0.3));
				} else {
					this._drawCircle(new Vector2(u.home, 600.0 - 55.0), 30.0 + 60.0 * k, new Color(1, 1, 1, 0.5 * (1.0 - k)));
					this._stext(cfg.title, 240, 64, new Color(1.0, 0.82, 0.4, 1.0 - k * 0.5));
				}
				continue;
			}

			if (kind === "desert_dryer") {
				continue;
			} else if (kind === "celeste_feather") {
				const bt = t - cast;
				const bk = clamp(bt / 24.0, 0.0, 1.0);
				const cx = Number(u.home ?? owner.x);
				const cy = Number(u.home_y ?? owner.y) - 28.0;
				const reach = Number(cfg.reach ?? 170.0);
				const r = 30.0 + reach * bk;
				this._drawArc(new Vector2(cx, cy), r, 0.0, TAU, Color.fromHex("ffd166", 0.9 * (1.0 - bk)), 5.0);
				this._drawArc(new Vector2(cx, cy), r * 0.72, 0.0, TAU, Color.fromHex("ff77a8", 0.85 * (1.0 - bk)), 3.5);
				continue;
			} else if (kind === "trans_beam") {
				this._draw_trans_beam(Number(u.origin_x), d, Number(u.reach), t - cast, u);
			} else {
				const cow_h = cfg.cow_h;
				const cow_tex = a._get_sprite(cfg.sprite);

				if (cfg.rider) {
					const cn = owner.char_name.toLowerCase();
					const rtex = a._get_sprite(`res://sprites/${cn}/${cn}_idle.png`);
					if (rtex) {
						const rh = 120.0;
						const rw = rtex.naturalWidth * rh / rtex.naturalHeight;
						const bob = -Math.abs(Math.sin(t * 0.45)) * 8.0;
						this._applyTransform(new Vector2(front - d * 60.0, 600.0 - cow_h * 0.75 + bob), 0.0, new Vector2(d, 1.0));
						this._drawTextureRect(rtex, new Rect2(-rw * 0.5, -rh, rw, rh));
						this._resetTransform();
					}
				}

				for (const c of u.cows) {
					const cx = front - d * Number(c.off);
					const cy = 600.0 + Number(c.yj) - Math.abs(Math.sin(t * 0.45 + Number(c.ph))) * 8.0;
					const h = cow_h * Number(c.sc);
					if (cow_tex) {
						const w = cow_tex.naturalWidth * h / cow_tex.naturalHeight;
						this._applyTransform(new Vector2(cx, cy), 0.0, new Vector2(d, 1.0));
						this._drawTextureRect(cow_tex, new Rect2(-w * 0.5, -h, w, h));
						this._resetTransform();
					} else {
						this._drawRect(new Rect2(cx - 40.0, cy - h, 80.0, h), Color.fromHex("8d5a3b"), true);
					}
				}
			}
		}
	}

	_draw_duel() {
		const a = this.app;
		const d = a.duel;
		if (!d || Object.keys(d).length === 0 || a.duel_3d != null) return;
		if (d.remote) {
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0, 0, 0, 0.82), true);
			this._text("¡DUELO DE PUJU EN CURSO!", 270, 48, Color.fromHex("ff4d6d"));
			this._text("Sincronizando duelo...", 330, 22, Color.fromHex("ffd166"));
			return;
		}
		const cfg = d.cfg;
		const t = d.t;
		const cast = cfg.cast | 0;
		if (t < cast) {
			const k = t / cast;
			this._drawRect(new Rect2(0, 0, a.W, a.H), new Color(0, 0, 0, k * 0.85), true);
			this._text(cfg.title, 220, 72, Color.fromHex("ff4d6d", k));
			this._text("¡PUJU LLAMA AL DUELO FINAL!", 300, 28, Color.fromHex("ffd166", k * 0.9));
		}
	}
}

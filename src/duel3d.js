import { Color, PI, Signal, TAU, Vector2, clamp, isTouchDevice, lerp, wrapf } from "./core.js";
import { getConnectedGamepads, isMouseButtonPressed, setMouseButton } from "./input_manager.js";
import { stagePoint } from "./stage_point.js";

const MOVE_SPEED = 6.5;
const TURN_SPEED = 2.6;
const MOUSE_SENS = 0.0025;
const PAD_LOOK_SENS = 2.8;
const GRAVITY = 24.0;
const JUMP_VEL = 7.5;
const FIRE_COOLDOWN = 0.35;
const DMG_BODY = 34;
const DMG_HEAD = 100;
const EYE_HEIGHT = 1.5;
const HEAD_Y = 1.55;
const BAR_W = 240.0;

const BOT_TURN = [1.8, 2.8, 4.2];
const BOT_NOISE = [0.22, 0.12, 0.05];
const BOT_THRESH = [0.22, 0.14, 0.09];
const BOT_FIRE = [0.05, 0.09, 0.18];
const BOT_SPREAD = [0.07, 0.04, 0.02];
const BOT_STRAFE = [0.3, 0.6, 1.0];
const BOT_HEAD = [0.0, 0.1, 0.35];

const JOY_RADIUS = 80.0;
const PLAYER_RADIUS = 0.4;
const PLAYER_HEIGHT = 1.8;

// Minimal 4x4 column-major matrix math for WebGL
function mat4Perspective(fovRad, aspect, near, far) {
	const f = 1.0 / Math.tan(fovRad * 0.5);
	const nf = 1.0 / (near - far);
	return new Float32Array([
		f / aspect, 0, 0, 0,
		0, f, 0, 0,
		0, 0, (far + near) * nf, -1,
		0, 0, (2 * far * near) * nf, 0,
	]);
}

function mat4ViewFromYawPitch(px, py, pz, yaw, pitch) {
	const cy = Math.cos(yaw);
	const sy = Math.sin(yaw);
	const cp = Math.cos(pitch);
	const sp = Math.sin(pitch);

	// Forward = (-sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch))
	// Right = (cos(yaw), 0, -sin(yaw))
	// Up = cross(Right, Forward)
	const rx = cy, ry = 0, rz = -sy;
	const fx = -sy * cp, fy = sp, fz = -cy * cp;
	const ux = ry * fz - rz * fy;
	const uy = rz * fx - rx * fz;
	const uz = rx * fy - ry * fx;

	// View matrix puts Right on row 0, Up on row 1, -Forward on row 2
	const bx = -fx, by = -fy, bz = -fz;
	return new Float32Array([
		rx, ux, bx, 0,
		ry, uy, by, 0,
		rz, uz, bz, 0,
		-(rx * px + ry * py + rz * pz),
		-(ux * px + uy * py + uz * pz),
		-(bx * px + by * py + bz * pz),
		1,
	]);
}

function mat4Mul(a, b) {
	const out = new Float32Array(16);
	for (let c = 0; c < 4; c++) {
		const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
		out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
		out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
		out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
		out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
	}
	return out;
}

function projectPoint(worldPos, vpMat, vpX, vpY, vpW, vpH) {
	const x = worldPos.x, y = worldPos.y, z = worldPos.z;
	const cx = vpMat[0] * x + vpMat[4] * y + vpMat[8] * z + vpMat[12];
	const cy = vpMat[1] * x + vpMat[5] * y + vpMat[9] * z + vpMat[13];
	const cw = vpMat[3] * x + vpMat[7] * y + vpMat[11] * z + vpMat[15];
	if (cw <= 0.05) return null;
	const ndcX = cx / cw;
	const ndcY = cy / cw;
	return {
		x: vpX + (ndcX * 0.5 + 0.5) * vpW,
		y: vpY + (0.5 - ndcY * 0.5) * vpH,
	};
}

function createBoxGeometry(cx, cy, cz, sx, sy, sz, color) {
	const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
	const x0 = cx - hx, x1 = cx + hx;
	const y0 = cy - hy, y1 = cy + hy;
	const z0 = cz - hz, z1 = cz + hz;
	const r = color.r, g = color.g, b = color.b;

	const faces = [
		// +Z
		{ n: [0, 0, 1], v: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]] },
		// -Z
		{ n: [0, 0, -1], v: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]] },
		// +X
		{ n: [1, 0, 0], v: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]] },
		// -X
		{ n: [-1, 0, 0], v: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] },
		// +Y
		{ n: [0, 1, 0], v: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]] },
		// -Y
		{ n: [0, -1, 0], v: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]] },
	];

	const positions = [];
	const normals = [];
	const colors = [];
	const idx = [0, 1, 2, 0, 2, 3];

	for (const f of faces) {
		for (const k of idx) {
			const p = f.v[k];
			positions.push(p[0], p[1], p[2]);
			normals.push(f.n[0], f.n[1], f.n[2]);
			colors.push(r, g, b);
		}
	}
	return { positions, normals, colors };
}

class Pl {
	constructor() {
		this.pos = { x: 0, y: 0.05, z: 0 };
		this.vel = { x: 0, y: 0, z: 0 };
		this.on_floor = false;
		this.on_wall = false;
		this.label = "";
		this.color = Color.WHITE;
		this.tex = null;
		this.hp = 100;
		this.cooldown = 0.0;
		this.yaw = 0.0;
		this.pitch = 0.0;
		this.is_bot = false;
		this.flash_t = 0.0;
		this.strafe_dir = 1.0;
		this.strafe_t = 0.0;
		this.noise = 0.0;
		this.noise_t = 0.0;
		this.aim_h = 1.0;
	}
}

export class Duel3D {
	constructor(glCanvas, stageEl) {
		this.glCanvas = glCanvas;
		this.stageEl = stageEl;

		this.shot_fired = new Signal();
		this.player_hit = new Signal();
		this.finished = new Signal();

		this._paused = false;
		this.bot_level = 1;
		this.time_left = 60.0;
		this.mouse_slot = -1;
		this.input_provider = null;

		// Online: the host simulates the duel and replicates it; the client only
		// renders the snapshots and sends its input back to the host.
		this._online = false;
		this._view_only = false;
		this.view_slot = 0;
		this._snapshot_applied = false;
		this._tracer_seq = 0;
		this._last_snapshot_tracer = 0;

		this._players = [];
		this._boxes = [];
		this._tracers = [];
		this._banner_text = "¡PREPARADOS!";
		this._split = false;
		this._intro = 2.0;
		this._ended = false;
		this._end_timer = 0.0;
		this._winner = -1;

		this._is_touch = false;
		this._touch_view_size = new Vector2(1152.0, 648.0);
		this._cam_finger = -1;
		this._cam_last = new Vector2(0, 0);
		this._joy_finger = -1;
		this._joy_base = new Vector2(0, 0);
		this._joy_pos = new Vector2(0, 0);
		this._touch_shoot = false;

		this._gl = null;
		this._glReady = false;
		this._glTextures = new Map();
		this._listeners = [];
		this._destroyed = false;
	}

	get paused() {
		return this._paused;
	}

	set paused(v) {
		if (this._paused === v) return;
		this._paused = v;
		if (this.glCanvas) {
			this.glCanvas.style.display = v ? "none" : "block";
		}
		if (v && document.pointerLockElement === this.stageEl && document.exitPointerLock) {
			try { document.exitPointerLock(); } catch {}
		}
	}

	setup(labels, colors, textures, bots, difficulty, duration_sec, mouse_idx, provider, view_size, opts = {}) {
		this.bot_level = clamp(difficulty | 0, 0, 2);
		this.time_left = duration_sec;
		this._online = Boolean(opts.online);
		this._view_only = Boolean(opts.viewOnly);
		this.view_slot = opts.viewSlot === 1 ? 1 : 0;
		// Online each player watches their own full-screen view, never split-screen.
		this._split = !this._online && !(Boolean(bots[0]) || Boolean(bots[1]));
		if (this._view_only) mouse_idx = this.view_slot;
		this.mouse_slot = mouse_idx;
		this.input_provider = provider;
		this._touch_view_size = view_size ? view_size.clone() : new Vector2(1152.0, 648.0);
		this._is_touch = isTouchDevice();

		this._build_arena();
		for (let i = 0; i < 2; i++) {
			const tex = i < textures.length ? textures[i] : null;
			const p = this._make_player(i, String(labels[i]), colors[i], tex, Boolean(bots[i]));
			this._players.push(p);
		}

		this._initWebGL();
		this._bindInputListeners();

		if (this.glCanvas) {
			this.glCanvas.style.display = "block";
		}
		if (this.mouse_slot >= 0 && !this._is_touch && !this._view_only && this.stageEl.requestPointerLock) {
			try {
				this.stageEl.requestPointerLock();
			} catch {}
		}
	}

	destroy() {
		if (this._destroyed) return;
		this._destroyed = true;
		for (const [el, type, fn, opts] of this._listeners) {
			el.removeEventListener(type, fn, opts);
		}
		this._listeners.length = 0;
		if (document.pointerLockElement === this.stageEl && document.exitPointerLock) {
			try { document.exitPointerLock(); } catch {}
		}
		if (this.glCanvas) {
			this.glCanvas.style.display = "none";
		}
		if (this._gl) {
			for (const tex of this._glTextures.values()) {
				this._gl.deleteTexture(tex);
			}
			this._glTextures.clear();
		}
	}

	_addListener(el, type, fn, opts) {
		el.addEventListener(type, fn, opts);
		this._listeners.push([el, type, fn, opts]);
	}

	_bindInputListeners() {
		let draggingMouse = false;
		let lastMouse = { x: 0, y: 0 };

		this._addListener(window, "mousemove", (e) => {
			if (this._paused || this._players.length === 0 || this._ended || this._is_touch) return;
			if (this._intro > 0.0 || this.mouse_slot < 0) return;

			const locked = document.pointerLockElement === this.stageEl;
			let dx = 0, dy = 0;
			if (locked) {
				dx = e.movementX || 0;
				dy = e.movementY || 0;
			} else if (draggingMouse) {
				dx = e.clientX - lastMouse.x;
				dy = e.clientY - lastMouse.y;
				lastMouse = { x: e.clientX, y: e.clientY };
			} else {
				return;
			}

			const p = this._players[this.mouse_slot];
			p.yaw -= dx * MOUSE_SENS;
			p.pitch = clamp(p.pitch - dy * MOUSE_SENS, -1.2, 1.2);
		});

		this._addListener(this.stageEl, "mousedown", (e) => {
			setMouseButton(e.button, true);
			if (this._paused || this._ended || this._is_touch) return;
			if (this.mouse_slot >= 0 && document.pointerLockElement !== this.stageEl) {
				if (this.stageEl.requestPointerLock) {
					try { this.stageEl.requestPointerLock(); } catch {}
				}
				draggingMouse = true;
				lastMouse = { x: e.clientX, y: e.clientY };
			}
		});

		this._addListener(window, "mouseup", (e) => {
			setMouseButton(e.button, false);
			draggingMouse = false;
		});

		this._addListener(this.stageEl, "touchstart", (e) => {
			if (this._paused || this._ended) return;
			this._is_touch = true;
			for (const t of e.changedTouches) {
				const p = this._clientToLogical(t.clientX, t.clientY);
				this._touch_down(t.identifier, p);
			}
			if (e.cancelable) e.preventDefault();
		}, { passive: false });

		this._addListener(this.stageEl, "touchmove", (e) => {
			if (this._paused || this._ended) return;
			for (const t of e.changedTouches) {
				const p = this._clientToLogical(t.clientX, t.clientY);
				this._touch_move(t.identifier, p);
			}
			if (e.cancelable) e.preventDefault();
		}, { passive: false });

		this._addListener(this.stageEl, "touchend", (e) => {
			for (const t of e.changedTouches) {
				this._touch_up(t.identifier);
			}
			if (e.cancelable) e.preventDefault();
		}, { passive: false });

		this._addListener(this.stageEl, "touchcancel", (e) => {
			for (const t of e.changedTouches) {
				this._touch_up(t.identifier);
			}
		});
	}

	_clientToLogical(clientX, clientY) {
		return stagePoint(this.stageEl, clientX, clientY);
	}

	_box(pos, size, col) {
		this._boxes.push({
			cx: pos[0], cy: pos[1], cz: pos[2],
			sx: size[0], sy: size[1], sz: size[2],
			minX: pos[0] - size[0] * 0.5, maxX: pos[0] + size[0] * 0.5,
			minY: pos[1] - size[1] * 0.5, maxY: pos[1] + size[1] * 0.5,
			minZ: pos[2] - size[2] * 0.5, maxZ: pos[2] + size[2] * 0.5,
			color: col,
		});
	}

	_build_arena() {
		this._boxes.length = 0;
		const sand = Color.fromHex("c9b27c");
		const wall = Color.fromHex("a89468");
		const crate = Color.fromHex("7a5230");
		const metal = Color.fromHex("56606b");

		this._box([0, -0.5, 0], [46, 1, 32], sand);
		this._box([0, 2.5, -16], [46, 5, 1], wall);
		this._box([0, 2.5, 16], [46, 5, 1], wall);
		this._box([-23, 2.5, 0], [1, 5, 32], wall);
		this._box([23, 2.5, 0], [1, 5, 32], wall);

		this._box([0, 0.6, 0], [1, 1.2, 8], metal);

		this._box([-8, 1.0, 6], [3, 2, 3], crate);
		this._box([8, 1.0, -6], [3, 2, 3], crate);
		this._box([-8, 0.75, -7], [2, 1.5, 2], crate);
		this._box([8, 0.75, 7], [2, 1.5, 2], crate);
		this._box([0, 1.5, -11], [6, 3, 1.5], wall);
		this._box([0, 1.5, 11], [6, 3, 1.5], wall);

		this._box([-13, 2.0, 3.5], [1.5, 4, 1.5], metal);
		this._box([13, 2.0, -3.5], [1.5, 4, 1.5], metal);
	}

	_make_player(slot, label, color, tex, is_bot) {
		const p = new Pl();
		p.label = label;
		p.color = color;
		p.tex = tex;
		p.is_bot = is_bot;
		p.yaw = slot === 0 ? -PI * 0.5 : PI * 0.5;
		p.pos = { x: slot === 0 ? -17.0 : 17.0, y: 0.05, z: 0.0 };
		return p;
	}

	_touch_down(idx, pos) {
		const half_x = this._touch_view_size.x * 0.5;
		const shoot_center = new Vector2(this._touch_view_size.x * 0.88, this._touch_view_size.y * 0.75);
		const in_shoot_btn = pos.distanceTo(shoot_center) < 55.0;

		if (pos.x < half_x) {
			if (this._joy_finger === -1) {
				this._joy_finger = idx;
				this._joy_base = pos.clone();
				this._joy_pos = pos.clone();
			}
		} else if (in_shoot_btn && this._intro <= 0.0) {
			this._touch_shoot = true;
		} else if (this._cam_finger === -1) {
			this._cam_finger = idx;
			this._cam_last = pos.clone();
		} else if (this._intro <= 0.0) {
			this._touch_shoot = true;
		}
	}

	_touch_up(idx) {
		if (idx === this._joy_finger) {
			this._joy_finger = -1;
			this._joy_base = new Vector2(0, 0);
			this._joy_pos = new Vector2(0, 0);
		}
		if (idx === this._cam_finger) {
			this._cam_finger = -1;
		}
	}

	_touch_move(idx, pos) {
		if (idx === this._joy_finger) {
			this._joy_pos = this._joy_base.add(pos.sub(this._joy_base).limitLength(JOY_RADIUS));
		} else if (idx === this._cam_finger && this._intro <= 0.0) {
			const rel = pos.sub(this._cam_last);
			this._cam_last = pos.clone();
			const sens = MOUSE_SENS * 1.8;
			if (this.mouse_slot >= 0 && this.mouse_slot < this._players.length) {
				const p = this._players[this.mouse_slot];
				p.yaw -= rel.x * sens;
				p.pitch = clamp(p.pitch - rel.y * sens, -1.2, 1.2);
			}
		}
	}

	_touch_joy_axes() {
		if (this._joy_finger === -1 || (this._joy_base.x === 0 && this._joy_base.y === 0)) {
			return new Vector2(0, 0);
		}
		return this._joy_pos.sub(this._joy_base).div(JOY_RADIUS);
	}

	_no_cmd() {
		return { fwd: 0.0, strafe: 0.0, turn: 0.0, shoot: false, jump: false, spread: 0.0 };
	}

	_human_cmd(slot, delta = 0.016) {
		const cmd = this._no_cmd();
		if (this._is_touch && slot === this.view_slot) {
			const joy = this._touch_joy_axes();
			const TOUCH_DEADZONE = 0.2;
			cmd.fwd = Math.abs(joy.y) > TOUCH_DEADZONE ? -joy.y : 0.0;
			cmd.strafe = Math.abs(joy.x) > TOUCH_DEADZONE ? joy.x : 0.0;
			cmd.shoot = this._touch_shoot;
			this._touch_shoot = false;
			return cmd;
		}

		const inp = this.input_provider ? this.input_provider(slot) : {};
		const l = inp.left ? 1.0 : 0.0;
		const r = inp.right ? 1.0 : 0.0;
		const kick = Boolean(inp.kick);
		const remote = Boolean(inp.remote);

		let strafe_mode = kick || Boolean(inp.has_pad) || remote;
		let shoot = Boolean(inp.punch);

		if (remote) {
			// The remote player sends its absolute aim; it is authoritative for it.
			const p = this._players[slot];
			const yaw = Number(inp.yaw);
			const pitch = Number(inp.pitch);
			if (Number.isFinite(yaw)) p.yaw = yaw;
			if (Number.isFinite(pitch)) p.pitch = clamp(pitch, -1.2, 1.2);
		} else {
			const look_x = Number(inp.look_x || 0.0);
			const look_y = Number(inp.look_y || 0.0);
			if (Math.abs(look_x) > 0.01 || Math.abs(look_y) > 0.01) {
				const p = this._players[slot];
				p.yaw -= look_x * PAD_LOOK_SENS * delta;
				p.pitch = clamp(p.pitch - look_y * PAD_LOOK_SENS * delta, -1.2, 1.2);
				strafe_mode = true;
			}
		}

		if (slot === this.mouse_slot && !remote) {
			strafe_mode = true;
			shoot = shoot || kick || isMouseButtonPressed(0);
		}
		cmd.fwd = (inp.up ? 1.0 : 0.0) - (inp.down ? 1.0 : 0.0);
		if (strafe_mode) cmd.strafe = r - l;
		else cmd.turn = l - r;
		cmd.shoot = shoot;
		cmd.jump = Boolean(inp.jump);
		return cmd;
	}

	// Client-side helper: reads the local player's intent and current aim so the
	// host can simulate that slot. Also applies gamepad look locally so aiming
	// feels immediate between snapshots.
	sample_input(slot, delta = 1.0 / 60.0) {
		if (this._players.length === 0) return null;
		const p = this._players[slot];
		const inp = this.input_provider ? (this.input_provider(slot) || {}) : {};
		const out = {
			left: Boolean(inp.left), right: Boolean(inp.right),
			up: Boolean(inp.up), down: Boolean(inp.down),
			jump: Boolean(inp.jump), punch: Boolean(inp.punch), kick: Boolean(inp.kick),
		};
		if (this._is_touch && slot === this.view_slot) {
			const joy = this._touch_joy_axes();
			const dz = 0.2;
			out.left = joy.x < -dz;
			out.right = joy.x > dz;
			out.up = joy.y < -dz;
			out.down = joy.y > dz;
			out.punch = out.punch || this._touch_shoot;
			this._touch_shoot = false;
		} else {
			out.punch = out.punch || out.kick || isMouseButtonPressed(0);
		}
		const lookX = Number(inp.look_x || 0.0);
		const lookY = Number(inp.look_y || 0.0);
		if (Math.abs(lookX) > 0.01 || Math.abs(lookY) > 0.01) {
			p.yaw -= lookX * PAD_LOOK_SENS * delta;
			p.pitch = clamp(p.pitch - lookY * PAD_LOOK_SENS * delta, -1.2, 1.2);
		}
		out.yaw = p.yaw;
		out.pitch = p.pitch;
		return out;
	}

	// Host-side state replication for online duels.
	snapshot() {
		if (this._players.length === 0) return null;
		return {
			t: this.time_left,
			i: this._intro,
			b: this._banner_text,
			e: this._ended ? 1 : 0,
			et: this._end_timer,
			w: this._winner,
			p: this._players.map((p) => ({
				x: p.pos.x, y: p.pos.y, z: p.pos.z,
				yaw: p.yaw, pitch: p.pitch,
				hp: p.hp, fl: p.flash_t, cd: p.cooldown,
			})),
			tr: this._tracers.map((t) => ({
				id: t.id,
				f: [t.from.x, t.from.y, t.from.z],
				to: [t.to.x, t.to.y, t.to.z],
			})),
		};
	}

	// Client-side state application. The local slot keeps its own aim so mouse /
	// gamepad look stays responsive; everything else comes from the host.
	apply_snapshot(s) {
		if (!s || this._players.length === 0) return;
		if (Number.isFinite(Number(s.t))) this.time_left = Number(s.t);
		if (Number.isFinite(Number(s.i))) this._intro = Number(s.i);
		if (s.b !== undefined) this._banner_text = String(s.b);
		this._ended = Boolean(s.e);
		if (Number.isFinite(Number(s.et))) this._end_timer = Number(s.et);
		if (Number.isFinite(Number(s.w))) this._winner = Number(s.w);

		const first = !this._snapshot_applied;
		this._snapshot_applied = true;
		const arr = Array.isArray(s.p) ? s.p : [];
		for (let i = 0; i < this._players.length && i < arr.length; i++) {
			const p = this._players[i];
			const d = arr[i] || {};
			if (Number.isFinite(Number(d.x))) p.pos.x = Number(d.x);
			if (Number.isFinite(Number(d.y))) p.pos.y = Number(d.y);
			if (Number.isFinite(Number(d.z))) p.pos.z = Number(d.z);
			if (first || i !== this.view_slot) {
				if (Number.isFinite(Number(d.yaw))) p.yaw = Number(d.yaw);
				if (Number.isFinite(Number(d.pitch))) p.pitch = Number(d.pitch);
			}
			const hp = Number(d.hp);
			if (Number.isFinite(hp)) {
				if (!first && hp < p.hp) this.player_hit.emit(i, false);
				p.hp = hp;
			}
			if (Number.isFinite(Number(d.fl))) p.flash_t = Number(d.fl);
			if (Number.isFinite(Number(d.cd))) p.cooldown = Number(d.cd);
		}

		if (Array.isArray(s.tr)) {
			let maxSeen = this._last_snapshot_tracer;
			this._tracers = s.tr.map((t) => {
				const id = Number(t.id) || 0;
				if (id > maxSeen) maxSeen = id;
				const f = Array.isArray(t.f) ? t.f : [0, 0, 0];
				const to = Array.isArray(t.to) ? t.to : [0, 0, 0];
				return {
					id,
					from: { x: Number(f[0]) || 0, y: Number(f[1]) || 0, z: Number(f[2]) || 0 },
					to: { x: Number(to[0]) || 0, y: Number(to[1]) || 0, z: Number(to[2]) || 0 },
					ttl: 0.06,
				};
			});
			if (maxSeen > this._last_snapshot_tracer) {
				this._last_snapshot_tracer = maxSeen;
				this.shot_fired.emit(0);
			}
		}
	}

	_bot_cmd(slot, delta) {
		const me = this._players[slot];
		const foe = this._players[1 - slot];
		const cmd = this._no_cmd();
		const toX = foe.pos.x - me.pos.x;
		const toZ = foe.pos.z - me.pos.z;
		const dist = Math.hypot(toX, toZ);

		me.noise_t -= delta;
		if (me.noise_t <= 0.0) {
			me.noise_t = 0.35;
			me.noise = (Math.random() * 2 - 1) * BOT_NOISE[this.bot_level];
			me.aim_h = Math.random() < BOT_HEAD[this.bot_level] ? 1.65 : 1.0;
		}

		const want_yaw = Math.atan2(-toX, -toZ) + me.noise;
		const rate = BOT_TURN[this.bot_level];
		const diff = wrapf(want_yaw - me.yaw, -PI, PI);
		me.yaw += clamp(diff, -rate * delta, rate * delta);
		me.pitch = lerp(me.pitch, Math.atan2(me.aim_h - EYE_HEIGHT, Math.max(dist, 0.1)), 0.2);

		me.strafe_t -= delta;
		if (me.strafe_t <= 0.0 || me.on_wall) {
			me.strafe_t = 0.6 + Math.random();
			if (Math.random() < 0.7) me.strafe_dir = -me.strafe_dir;
		}
		cmd.strafe = me.strafe_dir * BOT_STRAFE[this.bot_level];
		cmd.fwd = dist > 12.0 ? 0.8 : (dist < 5.0 ? -0.6 : 0.0);

		if (Math.abs(diff) < BOT_THRESH[this.bot_level] && Math.random() < BOT_FIRE[this.bot_level]) {
			cmd.shoot = true;
			cmd.spread = BOT_SPREAD[this.bot_level];
		}
		return cmd;
	}

	step(delta = 1.0 / 60.0) {
		if (this._paused || this._view_only || this._players.length === 0) return;

		for (let i = this._tracers.length - 1; i >= 0; i--) {
			this._tracers[i].ttl -= delta;
			if (this._tracers[i].ttl <= 0) this._tracers.splice(i, 1);
		}

		if (this._ended) {
			this._end_timer -= delta;
			if (this._end_timer <= 0.0) {
				const w = this._winner;
				this._players.length = 0;
				this.finished.emit(w);
			}
			return;
		}

		if (this._intro > 0.0) {
			this._intro -= delta;
			this._banner_text = this._intro > 0.7 ? "¡PREPARADOS!" : "¡YA!";
			if (this._intro <= 0.0) this._banner_text = "";
		} else {
			this.time_left -= delta;
			if (this.time_left <= 0.0) {
				this._time_up();
				return;
			}
		}

		for (let i = 0; i < 2; i++) {
			const p = this._players[i];
			p.cooldown = Math.max(0.0, p.cooldown - delta);
			p.flash_t = Math.max(0.0, p.flash_t - delta);
			let cmd = this._no_cmd();
			if (this._intro <= 0.0) {
				cmd = p.is_bot ? this._bot_cmd(i, delta) : this._human_cmd(i, delta);
			}
			this._move_player(p, cmd, delta);
			if (cmd.shoot) {
				this._try_shoot(i, cmd.spread);
			}
			if (this._ended) break;
		}
	}

	_move_player(p, cmd, delta) {
		p.yaw += cmd.turn * TURN_SPEED * delta;

		// Basis in Godot: forward = (-sin(yaw), 0, -cos(yaw)), right = (cos(yaw), 0, -sin(yaw))
		const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
		const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);

		let wx = fx * cmd.fwd + rx * cmd.strafe;
		let wz = fz * cmd.fwd + rz * cmd.strafe;
		const wlen = Math.hypot(wx, wz);
		if (wlen > 1.0) {
			wx /= wlen;
			wz /= wlen;
		}

		p.vel.x = wx * MOVE_SPEED;
		p.vel.z = wz * MOVE_SPEED;
		if (p.on_floor) {
			p.vel.y = cmd.jump ? JUMP_VEL : -1.0;
		} else {
			p.vel.y -= GRAVITY * delta;
		}

		p.on_wall = false;
		p.on_floor = false;

		// Move X
		p.pos.x += p.vel.x * delta;
		for (const b of this._boxes) {
			if (p.pos.y + PLAYER_HEIGHT > b.minY + 0.05 && p.pos.y < b.maxY - 0.05 &&
				p.pos.z + PLAYER_RADIUS > b.minZ && p.pos.z - PLAYER_RADIUS < b.maxZ) {
				if (p.pos.x + PLAYER_RADIUS > b.minX && p.pos.x - PLAYER_RADIUS < b.maxX) {
					if (p.vel.x > 0) p.pos.x = b.minX - PLAYER_RADIUS;
					else if (p.vel.x < 0) p.pos.x = b.maxX + PLAYER_RADIUS;
					p.on_wall = true;
				}
			}
		}

		// Move Z
		p.pos.z += p.vel.z * delta;
		for (const b of this._boxes) {
			if (p.pos.y + PLAYER_HEIGHT > b.minY + 0.05 && p.pos.y < b.maxY - 0.05 &&
				p.pos.x + PLAYER_RADIUS > b.minX && p.pos.x - PLAYER_RADIUS < b.maxX) {
				if (p.pos.z + PLAYER_RADIUS > b.minZ && p.pos.z - PLAYER_RADIUS < b.maxZ) {
					if (p.vel.z > 0) p.pos.z = b.minZ - PLAYER_RADIUS;
					else if (p.vel.z < 0) p.pos.z = b.maxZ + PLAYER_RADIUS;
					p.on_wall = true;
				}
			}
		}

		// Move Y
		p.pos.y += p.vel.y * delta;
		for (const b of this._boxes) {
			if (p.pos.x + PLAYER_RADIUS > b.minX && p.pos.x - PLAYER_RADIUS < b.maxX &&
				p.pos.z + PLAYER_RADIUS > b.minZ && p.pos.z - PLAYER_RADIUS < b.maxZ) {
				if (p.pos.y < b.maxY && p.pos.y + PLAYER_HEIGHT > b.minY) {
					if (p.vel.y <= 0 && p.pos.y >= b.maxY - 0.8) {
						p.pos.y = b.maxY;
						p.vel.y = 0;
						p.on_floor = true;
					} else if (p.vel.y > 0) {
						p.pos.y = b.minY - PLAYER_HEIGHT;
						p.vel.y = 0;
					}
				}
			}
		}

		// Player-player separation
		const other = this._players[0] === p ? this._players[1] : this._players[0];
		if (other) {
			const dx = p.pos.x - other.pos.x;
			const dz = p.pos.z - other.pos.z;
			const dist = Math.hypot(dx, dz);
			const minD = PLAYER_RADIUS * 2.0;
			if (dist < minD && dist > 1e-4 && Math.abs(p.pos.y - other.pos.y) < PLAYER_HEIGHT) {
				const push = (minD - dist) * 0.5;
				p.pos.x += (dx / dist) * push;
				p.pos.z += (dz / dist) * push;
				other.pos.x -= (dx / dist) * push;
				other.pos.z -= (dz / dist) * push;
			}
		}
	}

	_headBasis(p) {
		const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
		const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
		const rx = cy, ry = 0, rz = -sy;
		const fx = -sy * cp, fy = sp, fz = -cy * cp;
		const ux = ry * fz - rz * fy;
		const uy = rz * fx - rx * fz;
		const uz = rx * fy - ry * fx;
		return {
			origin: { x: p.pos.x, y: p.pos.y + EYE_HEIGHT, z: p.pos.z },
			right: { x: rx, y: ry, z: rz },
			up: { x: ux, y: uy, z: uz },
			fwd: { x: fx, y: fy, z: fz },
		};
	}

	_rayAABB(ro, rd, maxDist, b) {
		let tmin = 0.0;
		let tmax = maxDist;
		const axes = [
			[ro.x, rd.x, b.minX, b.maxX],
			[ro.y, rd.y, b.minY, b.maxY],
			[ro.z, rd.z, b.minZ, b.maxZ],
		];
		for (const [o, d, minB, maxB] of axes) {
			if (Math.abs(d) < 1e-8) {
				if (o < minB || o > maxB) return null;
			} else {
				let t1 = (minB - o) / d;
				let t2 = (maxB - o) / d;
				if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
				tmin = Math.max(tmin, t1);
				tmax = Math.min(tmax, t2);
				if (tmin > tmax) return null;
			}
		}
		return tmin;
	}

	_rayPlayer(ro, rd, maxDist, target) {
		// Intersect ray with cylinder/capsule approximation
		const cx = target.pos.x, cz = target.pos.z;
		const ox = ro.x - cx, oz = ro.z - cz;
		const a = rd.x * rd.x + rd.z * rd.z;
		const b = 2 * (ox * rd.x + oz * rd.z);
		const c = ox * ox + oz * oz - PLAYER_RADIUS * PLAYER_RADIUS;

		let bestT = null;
		if (Math.abs(a) > 1e-8) {
			const disc = b * b - 4 * a * c;
			if (disc >= 0) {
				const sq = Math.sqrt(disc);
				for (const t of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
					if (t >= 0 && t <= maxDist) {
						const y = ro.y + rd.y * t;
						if (y >= target.pos.y && y <= target.pos.y + PLAYER_HEIGHT) {
							if (bestT === null || t < bestT) bestT = t;
						}
					}
				}
			}
		}
		return bestT;
	}

	_try_shoot(slot, spread) {
		const p = this._players[slot];
		if (p.cooldown > 0.0) return;
		p.cooldown = FIRE_COOLDOWN;
		this.shot_fired.emit(slot);

		const hb = this._headBasis(p);
		const from = hb.origin;
		let dx = hb.fwd.x, dy = hb.fwd.y, dz = hb.fwd.z;
		if (spread > 0.0) {
			const sx = (Math.random() * 2 - 1) * spread;
			const sy = (Math.random() * 2 - 1) * spread;
			dx += hb.right.x * sx + hb.up.x * sy;
			dy += hb.right.y * sx + hb.up.y * sy;
			dz += hb.right.z * sx + hb.up.z * sy;
			const len = Math.hypot(dx, dy, dz) || 1;
			dx /= len; dy /= len; dz /= len;
		}
		const rd = { x: dx, y: dy, z: dz };
		let bestT = 80.0;
		let hitVictim = false;

		for (const box of this._boxes) {
			const t = this._rayAABB(from, rd, bestT, box);
			if (t !== null && t < bestT) bestT = t;
		}

		const vi = 1 - slot;
		const victim = this._players[vi];
		const vt = this._rayPlayer(from, rd, bestT, victim);
		if (vt !== null && vt < bestT) {
			bestT = vt;
			hitVictim = true;
		}

		const end = {
			x: from.x + rd.x * bestT,
			y: from.y + rd.y * bestT,
			z: from.z + rd.z * bestT,
		};

		if (hitVictim) {
			const headshot = (end.y - victim.pos.y) > HEAD_Y;
			victim.hp = Math.max(0, victim.hp - (headshot ? DMG_HEAD : DMG_BODY));
			victim.flash_t = 0.35;
			this.player_hit.emit(vi, headshot);
			if (victim.hp <= 0) this._finish(slot);
		}

		// Gun muzzle in world space: t * (0.22, -0.22, -0.6)
		const muzzle = {
			x: from.x + hb.right.x * 0.22 - hb.up.x * 0.22 + hb.fwd.x * 0.6,
			y: from.y + hb.right.y * 0.22 - hb.up.y * 0.22 + hb.fwd.y * 0.6,
			z: from.z + hb.right.z * 0.22 - hb.up.z * 0.22 + hb.fwd.z * 0.6,
		};
		this._tracers.push({ id: ++this._tracer_seq, from: muzzle, to: end, ttl: 0.06 });
	}

	_time_up() {
		const a = this._players[0];
		const b = this._players[1];
		if (a.hp > b.hp) this._finish(0);
		else if (b.hp > a.hp) this._finish(1);
		else this._finish(-1);
	}

	_finish(winner) {
		if (this._ended) return;
		this._ended = true;
		this._winner = winner;
		this._end_timer = 2.5;
		if (winner < 0) {
			this._banner_text = "¡EMPATE!";
		} else {
			this._banner_text = `¡${this._players[winner].label} GANA EL DUELO!`;
		}
	}

	_initWebGL() {
		if (!this.glCanvas) return;
		const gl = this.glCanvas.getContext("webgl", { antialias: true, alpha: false }) ||
			this.glCanvas.getContext("experimental-webgl", { antialias: true, alpha: false });
		if (!gl) return;
		this._gl = gl;

		const vsBox = `
			attribute vec3 aPos;
			attribute vec3 aNorm;
			attribute vec3 aCol;
			uniform mat4 uMVP;
			varying vec3 vNorm;
			varying vec3 vCol;
			void main() {
				gl_Position = uMVP * vec4(aPos, 1.0);
				vNorm = aNorm;
				vCol = aCol;
			}
		`;
		const fsBox = `
			precision mediump float;
			varying vec3 vNorm;
			varying vec3 vCol;
			void main() {
				vec3 lightDir = normalize(vec3(0.41, 0.82, 0.39));
				float diff = max(dot(normalize(vNorm), lightDir), 0.0);
				vec3 lit = vCol * (0.64 + 0.55 * diff);
				gl_FragColor = vec4(lit, 1.0);
			}
		`;

		const vsSprite = `
			attribute vec3 aPos;
			attribute vec2 aUV;
			uniform mat4 uMVP;
			varying vec2 vUV;
			void main() {
				gl_Position = uMVP * vec4(aPos, 1.0);
				vUV = aUV;
			}
		`;
		const fsSprite = `
			precision mediump float;
			uniform sampler2D uTex;
			uniform float uHasTex;
			uniform vec3 uColor;
			varying vec2 vUV;
			void main() {
				if (uHasTex > 0.5) {
					vec4 c = texture2D(uTex, vUV);
					if (c.a < 0.35) discard;
					gl_FragColor = c;
				} else {
					gl_FragColor = vec4(uColor, 1.0);
				}
			}
		`;

		const compile = (type, src) => {
			const s = gl.createShader(type);
			gl.shaderSource(s, src);
			gl.compileShader(s);
			return s;
		};
		const link = (vsSrc, fsSrc) => {
			const prog = gl.createProgram();
			gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
			gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
			gl.linkProgram(prog);
			return prog;
		};

		this._boxProg = link(vsBox, fsBox);
		this._spriteProg = link(vsSprite, fsSprite);

		// Build static arena buffer
		const posArr = [], normArr = [], colArr = [];
		for (const b of this._boxes) {
			const g = createBoxGeometry(b.cx, b.cy, b.cz, b.sx, b.sy, b.sz, b.color);
			posArr.push(...g.positions);
			normArr.push(...g.normals);
			colArr.push(...g.colors);
		}
		this._arenaVertCount = posArr.length / 3;

		this._arenaPosBuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaPosBuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(posArr), gl.STATIC_DRAW);

		this._arenaNormBuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaNormBuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normArr), gl.STATIC_DRAW);

		this._arenaColBuf = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaColBuf);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colArr), gl.STATIC_DRAW);

		// Dynamic buffer for gun / billboard / tracers
		this._dynPosBuf = gl.createBuffer();
		this._dynNormBuf = gl.createBuffer();
		this._dynColBuf = gl.createBuffer();
		this._dynUVBuf = gl.createBuffer();

		this._glReady = true;
	}

	_getGLTexture(img) {
		if (!this._gl || !img) return null;
		if (this._glTextures.has(img)) return this._glTextures.get(img);
		const gl = this._gl;
		const tex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		try {
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
			this._glTextures.set(img, tex);
			return tex;
		} catch {
			return null;
		}
	}

	render(ctx2d, viewW, viewH, dpr = 1) {
		if (this._players.length === 0) return;

		const views = this._split ? 2 : 1;
		const vw = viewW / views;

		// Render WebGL 3D world
		const nameTags = [];
		if (this._glReady && this._gl) {
			const gl = this._gl;
			const gw = Math.round(viewW * dpr);
			const gh = Math.round(viewH * dpr);
			if (this.glCanvas.width !== gw || this.glCanvas.height !== gh) {
				this.glCanvas.width = gw;
				this.glCanvas.height = gh;
			}

			gl.enable(gl.DEPTH_TEST);
			gl.enable(gl.SCISSOR_TEST);

			for (let v = 0; v < views; v++) {
				const camIdx = this._split ? v : this.view_slot;
				const p = this._players[camIdx];
				const opp = this._players[1 - camIdx];
				const vx = Math.round(v * vw * dpr);
				const vwidth = Math.round(vw * dpr);
				gl.viewport(vx, 0, vwidth, gh);
				gl.scissor(vx, 0, vwidth, gh);
				gl.clearColor(0x87 / 255, 0xb4 / 255, 0xd9 / 255, 1.0);
				gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

				const aspect = vw / Math.max(viewH, 1);
				const proj = mat4Perspective((78.0 * PI) / 180.0, aspect, 0.1, 120.0);
				const eyeY = p.pos.y + EYE_HEIGHT;
				const view = mat4ViewFromYawPitch(p.pos.x, eyeY, p.pos.z, p.yaw, p.pitch);
				const mvp = mat4Mul(proj, view);

				// Draw arena boxes
				gl.useProgram(this._boxProg);
				gl.uniformMatrix4fv(gl.getUniformLocation(this._boxProg, "uMVP"), false, mvp);

				const aPos = gl.getAttribLocation(this._boxProg, "aPos");
				const aNorm = gl.getAttribLocation(this._boxProg, "aNorm");
				const aCol = gl.getAttribLocation(this._boxProg, "aCol");

				gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaPosBuf);
				gl.enableVertexAttribArray(aPos);
				gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

				gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaNormBuf);
				gl.enableVertexAttribArray(aNorm);
				gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

				gl.bindBuffer(gl.ARRAY_BUFFER, this._arenaColBuf);
				gl.enableVertexAttribArray(aCol);
				gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0);

				gl.drawArrays(gl.TRIANGLES, 0, this._arenaVertCount);

				// Draw opponent (billboard sprite or colored box)
				const oppCenter = { x: opp.pos.x, y: opp.pos.y + 0.95, z: opp.pos.z };
				const toCamX = p.pos.x - opp.pos.x;
				const toCamZ = p.pos.z - opp.pos.z;
				const horizLen = Math.hypot(toCamX, toCamZ) || 1;
				const bRightX = toCamZ / horizLen;
				const bRightZ = -toCamX / horizLen;
				const spriteH = 1.9;
				const spriteW = opp.tex ? spriteH * (opp.tex.width / Math.max(opp.tex.height, 1)) : 0.85;
				const hw = spriteW * 0.5;
				const hh = spriteH * 0.5;

				const quadPos = new Float32Array([
					oppCenter.x - bRightX * hw, oppCenter.y - hh, oppCenter.z - bRightZ * hw,
					oppCenter.x + bRightX * hw, oppCenter.y - hh, oppCenter.z + bRightZ * hw,
					oppCenter.x + bRightX * hw, oppCenter.y + hh, oppCenter.z + bRightZ * hw,
					oppCenter.x - bRightX * hw, oppCenter.y - hh, oppCenter.z - bRightZ * hw,
					oppCenter.x + bRightX * hw, oppCenter.y + hh, oppCenter.z + bRightZ * hw,
					oppCenter.x - bRightX * hw, oppCenter.y + hh, oppCenter.z - bRightZ * hw,
				]);
				const quadUV = new Float32Array([
					0, 1, 1, 1, 1, 0,
					0, 1, 1, 0, 0, 0,
				]);

				gl.useProgram(this._spriteProg);
				gl.uniformMatrix4fv(gl.getUniformLocation(this._spriteProg, "uMVP"), false, mvp);
				const glTex = this._getGLTexture(opp.tex);
				gl.uniform1f(gl.getUniformLocation(this._spriteProg, "uHasTex"), glTex ? 1.0 : 0.0);
				gl.uniform3f(gl.getUniformLocation(this._spriteProg, "uColor"), opp.color.r, opp.color.g, opp.color.b);
				if (glTex) {
					gl.activeTexture(gl.TEXTURE0);
					gl.bindTexture(gl.TEXTURE_2D, glTex);
					gl.uniform1i(gl.getUniformLocation(this._spriteProg, "uTex"), 0);
				}

				const sPos = gl.getAttribLocation(this._spriteProg, "aPos");
				const sUV = gl.getAttribLocation(this._spriteProg, "aUV");
				gl.bindBuffer(gl.ARRAY_BUFFER, this._dynPosBuf);
				gl.bufferData(gl.ARRAY_BUFFER, quadPos, gl.DYNAMIC_DRAW);
				gl.enableVertexAttribArray(sPos);
				gl.vertexAttribPointer(sPos, 3, gl.FLOAT, false, 0, 0);

				gl.bindBuffer(gl.ARRAY_BUFFER, this._dynUVBuf);
				gl.bufferData(gl.ARRAY_BUFFER, quadUV, gl.DYNAMIC_DRAW);
				gl.enableVertexAttribArray(sUV);
				gl.vertexAttribPointer(sUV, 2, gl.FLOAT, false, 0, 0);
				gl.drawArrays(gl.TRIANGLES, 0, 6);

				// Draw tracer lines as thin unlit quads
				for (const tr of this._tracers) {
					const tPos = new Float32Array([
						tr.from.x, tr.from.y - 0.02, tr.from.z,
						tr.to.x, tr.to.y - 0.02, tr.to.z,
						tr.to.x, tr.to.y + 0.02, tr.to.z,
						tr.from.x, tr.from.y - 0.02, tr.from.z,
						tr.to.x, tr.to.y + 0.02, tr.to.z,
						tr.from.x, tr.from.y + 0.02, tr.from.z,
					]);
					gl.uniform1f(gl.getUniformLocation(this._spriteProg, "uHasTex"), 0.0);
					gl.uniform3f(gl.getUniformLocation(this._spriteProg, "uColor"), 1.0, 0.82, 0.4);
					gl.bindBuffer(gl.ARRAY_BUFFER, this._dynPosBuf);
					gl.bufferData(gl.ARRAY_BUFFER, tPos, gl.DYNAMIC_DRAW);
					gl.drawArrays(gl.TRIANGLES, 0, 6);
				}

				// Draw first-person gun in view space (clear depth so gun doesn't clip)
				gl.clear(gl.DEPTH_BUFFER_BIT);
				gl.useProgram(this._boxProg);
				gl.uniformMatrix4fv(gl.getUniformLocation(this._boxProg, "uMVP"), false, proj);
				const gun = createBoxGeometry(0.22, -0.22, -0.4, 0.08, 0.12, 0.5, Color.fromHex("2b2b30"));
				gl.bindBuffer(gl.ARRAY_BUFFER, this._dynPosBuf);
				gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gun.positions), gl.DYNAMIC_DRAW);
				gl.enableVertexAttribArray(aPos);
				gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

				gl.bindBuffer(gl.ARRAY_BUFFER, this._dynNormBuf);
				gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gun.normals), gl.DYNAMIC_DRAW);
				gl.enableVertexAttribArray(aNorm);
				gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);

				gl.bindBuffer(gl.ARRAY_BUFFER, this._dynColBuf);
				gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(gun.colors), gl.DYNAMIC_DRAW);
				gl.enableVertexAttribArray(aCol);
				gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, 0, 0);
				gl.drawArrays(gl.TRIANGLES, 0, 36);

				// Project opponent nametag
				const tagPt = projectPoint({ x: opp.pos.x, y: opp.pos.y + 2.2, z: opp.pos.z }, mvp, v * vw, 0, vw, viewH);
				if (tagPt && tagPt.x >= v * vw && tagPt.x <= (v + 1) * vw) {
					nameTags.push({ pt: tagPt, label: opp.label, color: opp.color });
				}
			}
			gl.disable(gl.SCISSOR_TEST);
		} else {
			// Fallback solid sky if WebGL disabled
			ctx2d.fillStyle = "#87b4d9";
			ctx2d.fillRect(0, 0, viewW, viewH);
		}

		// Render 2D HUD overlay
		ctx2d.clearRect(0, 0, viewW, viewH);

		// Opponent floating 3D nametags
		for (const tag of nameTags) {
			ctx2d.font = '700 16px "Segoe UI", system-ui, sans-serif';
			ctx2d.textAlign = "center";
			ctx2d.textBaseline = "middle";
			ctx2d.strokeStyle = "#000000";
			ctx2d.lineWidth = 4;
			ctx2d.strokeText(tag.label, tag.pt.x, tag.pt.y);
			ctx2d.fillStyle = tag.color.toCss();
			ctx2d.fillText(tag.label, tag.pt.x, tag.pt.y);
		}

		// Split divider
		if (this._split) {
			ctx2d.fillStyle = "rgba(0,0,0,0.85)";
			ctx2d.fillRect(vw - 2, 0, 4, viewH);
		}

		// Per-player HUD
		for (let i = 0; i < 2; i++) {
			const p = this._players[i];
			const area = this._split
				? { x: i * vw, y: 0, w: vw, h: viewH }
				: { x: 0, y: 0, w: viewW, h: viewH };
			const own = this._split || i === this.view_slot;

			if (own && p.flash_t > 0) {
				ctx2d.fillStyle = `rgba(255,0,0,${clamp(p.flash_t * 1.6, 0.0, 0.5)})`;
				ctx2d.fillRect(area.x, area.y, area.w, area.h);
			}

			if (own) {
				ctx2d.font = '700 32px "Segoe UI", system-ui, sans-serif';
				ctx2d.textAlign = "center";
				ctx2d.textBaseline = "middle";
				ctx2d.strokeStyle = "#000000";
				ctx2d.lineWidth = 4;
				ctx2d.strokeText("+", area.x + area.w * 0.5, area.y + area.h * 0.5);
				ctx2d.fillStyle = "rgba(255,255,255,0.9)";
				ctx2d.fillText("+", area.x + area.w * 0.5, area.y + area.h * 0.5);
			}

			const barX = own ? area.x + 20.0 : area.x + area.w - BAR_W - 20.0;
			const barY = own ? area.y + area.h - 70.0 : area.y + 56.0;

			ctx2d.fillStyle = "rgba(0,0,0,0.7)";
			ctx2d.fillRect(barX - 2, barY - 2, BAR_W + 4, 22);
			ctx2d.fillStyle = p.color.toCss();
			ctx2d.fillRect(barX, barY, BAR_W * (p.hp / 100.0), 18);

			ctx2d.font = '700 16px "Segoe UI", system-ui, sans-serif';
			ctx2d.textAlign = "left";
			ctx2d.textBaseline = "bottom";
			ctx2d.strokeStyle = "#000000";
			ctx2d.lineWidth = 4;
			const hpTxt = `${p.label}   ${p.hp}`;
			ctx2d.strokeText(hpTxt, barX, barY - 4);
			ctx2d.fillStyle = "#ffffff";
			ctx2d.fillText(hpTxt, barX, barY - 4);
		}

		// Timer
		ctx2d.font = '700 30px "Segoe UI", system-ui, sans-serif';
		ctx2d.textAlign = "center";
		ctx2d.textBaseline = "top";
		ctx2d.strokeStyle = "#000000";
		ctx2d.lineWidth = 5;
		const timerTxt = String(Math.max(Math.ceil(this.time_left), 0));
		ctx2d.strokeText(timerTxt, viewW * 0.5, 10);
		ctx2d.fillStyle = "#ffd166";
		ctx2d.fillText(timerTxt, viewW * 0.5, 10);

		// Banner
		if (this._banner_text) {
			ctx2d.font = '800 52px "Segoe UI", system-ui, sans-serif';
			ctx2d.textAlign = "center";
			ctx2d.textBaseline = "middle";
			ctx2d.strokeStyle = "#000000";
			ctx2d.lineWidth = 7;
			ctx2d.strokeText(this._banner_text, viewW * 0.5, viewH * 0.4);
			ctx2d.fillStyle = "#ff4d6d";
			ctx2d.fillText(this._banner_text, viewW * 0.5, viewH * 0.4);
		}

		// Hint
		let hint;
		if (this._is_touch) {
			hint = "[Izq] Joystick mover   [Der] Arrastrar para apuntar   [Botón] Disparar";
		} else if (this.mouse_slot >= 0) {
			hint = "[CLIC + RATÓN] Apuntar   [W/S/A/D] Mover   [CLIC / PUÑO] Disparar   [ESPACIO] Saltar";
		} else if (getConnectedGamepads().length > 0) {
			hint = "[Stick Izq] Mover   [Stick Der] Apuntar cámara   [X/Cuadrado] Disparar   [Y/Triángulo] Saltar";
		} else {
			hint = "[Flechas/WASD] Mover y girar   [mantén PATADA + A/D] Moverte de lado   [PUÑO] Disparar";
		}
		ctx2d.font = '600 14px "Segoe UI", system-ui, sans-serif';
		ctx2d.textAlign = "center";
		ctx2d.textBaseline = "bottom";
		ctx2d.strokeStyle = "#000000";
		ctx2d.lineWidth = 3;
		ctx2d.strokeText(hint, viewW * 0.5, viewH - 8);
		ctx2d.fillStyle = "rgba(255,255,255,0.85)";
		ctx2d.fillText(hint, viewW * 0.5, viewH - 8);

		if (this._is_touch) {
			this._draw_touch_overlay(ctx2d);
		}
	}

	_draw_touch_overlay(ctx) {
		if (this._joy_finger !== -1) {
			ctx.beginPath();
			ctx.arc(this._joy_base.x, this._joy_base.y, JOY_RADIUS, 0, TAU);
			ctx.fillStyle = "rgba(255,255,255,0.12)";
			ctx.fill();
			ctx.lineWidth = 2.0;
			ctx.strokeStyle = "rgba(255,255,255,0.3)";
			ctx.stroke();

			const thumbR = JOY_RADIUS * 0.38;
			ctx.beginPath();
			ctx.arc(this._joy_pos.x, this._joy_pos.y, thumbR, 0, TAU);
			ctx.fillStyle = "rgba(255,255,255,0.55)";
			ctx.fill();
			ctx.lineWidth = 2.0;
			ctx.strokeStyle = "rgba(255,255,255,0.9)";
			ctx.stroke();
		} else {
			const ix = this._touch_view_size.x * 0.22;
			const iy = this._touch_view_size.y * 0.72;
			ctx.beginPath();
			ctx.arc(ix, iy, JOY_RADIUS, 0, TAU);
			ctx.fillStyle = "rgba(255,255,255,0.06)";
			ctx.fill();
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = "rgba(255,255,255,0.15)";
			ctx.stroke();

			const sz = JOY_RADIUS * 0.3;
			ctx.beginPath();
			ctx.moveTo(ix - sz, iy);
			ctx.lineTo(ix + sz, iy);
			ctx.moveTo(ix, iy - sz);
			ctx.lineTo(ix, iy + sz);
			ctx.lineWidth = 2.0;
			ctx.strokeStyle = "rgba(255,255,255,0.25)";
			ctx.stroke();
		}

		if (this._cam_finger === -1) {
			const cx = this._touch_view_size.x * 0.72;
			const cy = this._touch_view_size.y * 0.55;
			ctx.beginPath();
			ctx.arc(cx, cy, 22, 0, TAU);
			ctx.lineWidth = 1.5;
			ctx.strokeStyle = "rgba(255,255,255,0.13)";
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(cx, cy, 10, 0, TAU);
			ctx.stroke();
		}

		const sx = this._touch_view_size.x * 0.88;
		const sy = this._touch_view_size.y * 0.75;
		ctx.beginPath();
		ctx.arc(sx, sy, 38, 0, TAU);
		ctx.fillStyle = "rgba(255,77,109,0.22)";
		ctx.fill();
		ctx.lineWidth = 2.5;
		ctx.strokeStyle = "rgba(255,77,109,0.7)";
		ctx.stroke();

		ctx.beginPath();
		ctx.arc(sx, sy, 6, 0, TAU);
		ctx.fillStyle = "rgba(255,77,109,0.8)";
		ctx.fill();
	}
}

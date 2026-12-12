import { Color, TAU, Vector2, isTouchDevice } from "./core.js";
import { setVirtualKey } from "./input_manager.js";
import { NetworkManager } from "./network_manager.js";
import { stagePoint } from "./stage_point.js";

const FORCE_SHOW = false;
const BASE_W = 1152.0;
const BASE_H = 648.0;

const PAGE_SELECT = 1;
const PAGE_FIGHT = 3;
const PAGE_PAUSE = 5;

const DEF_KEYS = {
	left: "KeyA", right: "KeyD", up: "KeyW", down: "KeyS",
	jump: "Space", punch: "KeyY", kick: "KeyU", ultimate: "KeyI",
};
const GRAB_KEY = "KeyH";

const STICK_RADIUS = 70.0;
const STICK_ZONE_X = 0.5;
const STICK_ZONE_Y = 0.25;
const STICK_HOME = new Vector2(150.0, 510.0);

export class TouchControls {
	constructor(mainApp, touchCanvas, stageEl) {
		this.mainApp = mainApp;
		this.canvas = touchCanvas;
		this.ctx = touchCanvas.getContext("2d");
		this.stageEl = stageEl;

		this.enabled = FORCE_SHOW || isTouchDevice();
		this.held = new Map();
		this.btn_fingers = new Map();
		this.stick_finger = -1;
		this.stick_base = new Vector2(0, 0);
		this.stick_pos = new Vector2(0, 0);

		this._bindEvents();
	}

	_bindEvents() {
		if (typeof window === "undefined") return;

		window.addEventListener("blur", () => this._release_all());
		document.addEventListener("visibilitychange", () => {
			if (document.hidden) this._release_all();
		});

		const onTouchStart = (e) => {
			// Dynamically enable touch overlay if user touches the screen (e.g. hybrid laptops / tablets)
			if (!this.enabled) {
				this.enabled = true;
			}
			if (!this._shouldIntercept()) return;
			let handled = false;
			for (const t of e.changedTouches) {
				const p = this._clientToLogical(t.clientX, t.clientY);
				if (this._touch_down(t.identifier, p)) {
					handled = true;
				}
			}
			if (handled && e.cancelable) e.preventDefault();
		};

		const onTouchMove = (e) => {
			if (!this.enabled || !this._shouldIntercept()) {
				if (this.held.size > 0 || this.btn_fingers.size > 0 || this.stick_finger !== -1) {
					this._release_all();
				}
				return;
			}
			let handled = false;
			for (const t of e.changedTouches) {
				const p = this._clientToLogical(t.clientX, t.clientY);
				if (this._touch_move(t.identifier, p)) {
					handled = true;
				}
			}
			if (handled && e.cancelable) e.preventDefault();
		};

		const onTouchEnd = (e) => {
			if (!this.enabled) return;
			let handled = false;
			for (const t of e.changedTouches) {
				if (this._touch_up(t.identifier)) {
					handled = true;
				}
			}
			if (handled && e.cancelable) e.preventDefault();
		};

		this.stageEl.addEventListener("touchstart", onTouchStart, { passive: false });
		this.stageEl.addEventListener("touchmove", onTouchMove, { passive: false });
		this.stageEl.addEventListener("touchend", onTouchEnd, { passive: false });
		this.stageEl.addEventListener("touchcancel", onTouchEnd, { passive: false });
	}

	_shouldIntercept() {
		if (!this.mainApp) return false;
		if (this.mainApp.page !== PAGE_FIGHT) return false;
		if (this.mainApp.round_over && this.mainApp.over_timer > 60) return false;
		if (this.mainApp.yose_keyboard && this.mainApp.yose_keyboard.isOpen) return false;
		if (this.mainApp.duel_3d != null) return false;
		return true;
	}

	_clientToLogical(clientX, clientY) {
		return stagePoint(this.stageEl, clientX, clientY);
	}

	_page() {
		return this.mainApp ? this.mainApp.page : -1;
	}

	_key_for(id) {
		switch (id) {
			case "pause": return "KeyO";
			case "back": return "Escape";
			case "diff": return "KeyC";
			case "grab": return GRAB_KEY;
			case "yose": return "YoseOpen";
			case "yoseulti": return "YoseUltOpen";
		}
		const keys = this.mainApp && this.mainApp.p1_keys ? this.mainApp.p1_keys : {};
		return keys[id] || DEF_KEYS[id] || "Space";
	}

	_set_key(key, down) {
		if (Boolean(this.held.get(key)) === Boolean(down)) return;
		this.held.set(key, Boolean(down));
		setVirtualKey(key, Boolean(down));
		if (down && this.mainApp && typeof this.mainApp._handleKeyPress === "function") {
			this.mainApp._handleKeyPress(key, false);
		}
	}

	_release_all() {
		for (const [k, isDown] of this.held.entries()) {
			if (isDown) this._set_key(k, false);
		}
		this.held.clear();
		this.btn_fingers.clear();
		this.stick_finger = -1;
	}

	_is_held(id) {
		return Boolean(this.held.get(this._key_for(id)));
	}

	_b(id, label, x, y, r, hex) {
		return { id, label, pos: new Vector2(x, y), r, col: Color.fromHex(hex) };
	}

	_buttons() {
		const page = this._page();
		const out = [];
		const app = this.mainApp;
		if (page === PAGE_FIGHT && app.round_over && app.over_timer > 60) {
			if (NetworkManager.is_online) {
				out.push(this._b("jump", "SELECCIÓN", 1040, 540, 56, "2ecc71"));
			} else {
				out.push(this._b("jump", "OTRA", 1040, 540, 56, "2ecc71"));
				out.push(this._b("back", "MENÚ", 930, 540, 44, "e63946"));
			}
		} else if (page === PAGE_FIGHT) {
			const isYoseChar = (f) => f && String(f.char_name || "").toUpperCase() === "YOSERYAGO";
			// En online, el cliente controla al jugador 2.
			const localFighter = NetworkManager.is_online && !NetworkManager.is_host ? app.p2 : app.p1;
			const isYose = isYoseChar(localFighter);
			if (isYose) {
				out.push(this._b("yose", "ATACAR", 975, 505, 62, "ff5a36"));
				out.push(this._b("jump", "SALTO", 1060, 600, 46, "2ecc71"));
				out.push(this._b("yoseulti", "ULTI", 900, 395, 40, "ffd166"));
				out.push(this._b("grab", "AGARRE", 1060, 360, 36, "e63946"));
				out.push(this._b("pause", "II", 1100, 44, 28, "ffffff"));
			} else {
				out.push(this._b("punch", "PUÑO", 930, 540, 52, "ff8c42"));
				out.push(this._b("kick", "PATADA", 1040, 470, 52, "4cc9f0"));
				out.push(this._b("jump", "SALTO", 1060, 585, 50, "2ecc71"));
				out.push(this._b("ultimate", "ULTI", 930, 420, 44, "ffd166"));
				out.push(this._b("grab", "AGARRE", 1060, 360, 40, "e63946"));
				out.push(this._b("pause", "II", 1100, 44, 28, "ffffff"));
			}
		} else if (page === PAGE_PAUSE) {
			out.push(this._b("jump", "OK", 1040, 540, 56, "2ecc71"));
			out.push(this._b("back", "ATRÁS", 930, 540, 44, "e63946"));
			out.push(this._b("pause", "II", 1100, 44, 28, "ffffff"));
		} else {
			out.push(this._b("jump", "OK", 1040, 540, 56, "2ecc71"));
			out.push(this._b("back", "ATRÁS", 930, 540, 44, "e63946"));
			if (page === PAGE_SELECT) {
				out.push(this._b("diff", "NIVEL", 1040, 410, 40, "ffd166"));
			}
		}
		return out;
	}

	_hit_button(p) {
		for (const b of this._buttons()) {
			if (b.pos.distanceTo(p) <= b.r * 1.15) return b.id;
		}
		return "";
	}

	_touch_down(index, p) {
		const id = this._hit_button(p);
		if (id !== "") {
			this.btn_fingers.set(index, id);
			this._set_key(this._key_for(id), true);
			return true;
		}
		// In menus the stick only grabs touches on its own circle, so buttons stay tappable
		const inZone = this._page() === PAGE_FIGHT
			? p.x < BASE_W * STICK_ZONE_X && p.y > BASE_H * STICK_ZONE_Y
			: p.distanceTo(STICK_HOME) <= STICK_RADIUS * 1.4;
		if (this.stick_finger === -1 && inZone) {
			this.stick_finger = index;
			this.stick_base = p.clone();
			this.stick_pos = p.clone();
			this._update_stick();
			return true;
		}
		return false;
	}

	_touch_move(index, p) {
		if (index === this.stick_finger) {
			this.stick_pos = this.stick_base.add(p.sub(this.stick_base).limitLength(STICK_RADIUS));
			this._update_stick();
			return true;
		}
		return false;
	}

	_touch_up(index) {
		let handled = false;
		if (this.btn_fingers.has(index)) {
			const id = this.btn_fingers.get(index);
			this.btn_fingers.delete(index);
			this._set_key(this._key_for(id), false);
			handled = true;
		}
		if (index === this.stick_finger) {
			this.stick_finger = -1;
			this._set_key(this._key_for("left"), false);
			this._set_key(this._key_for("right"), false);
			this._set_key(this._key_for("up"), false);
			this._set_key(this._key_for("down"), false);
			handled = true;
		}
		return handled;
	}

	_update_stick() {
		const v = this.stick_pos.sub(this.stick_base).div(STICK_RADIUS);
		this._set_key(this._key_for("left"), v.x < -0.4);
		this._set_key(this._key_for("right"), v.x > 0.4);
		this._set_key(this._key_for("up"), v.y < -0.55);
		this._set_key(this._key_for("down"), v.y > 0.45);
	}

	draw(dpr = 1) {
		const ctx = this.ctx;
		if (!ctx) return;

		const targetW = Math.round(BASE_W * dpr);
		const targetH = Math.round(BASE_H * dpr);
		if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
			this.canvas.width = targetW;
			this.canvas.height = targetH;
		}

		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, BASE_W, BASE_H);

		if (!this.enabled || !this._shouldIntercept()) {
			if (this.held.size > 0 || this.btn_fingers.size > 0 || this.stick_finger !== -1) {
				this._release_all();
			}
			return;
		}

		const active = this.stick_finger !== -1;
		const base = active ? this.stick_base : STICK_HOME;
		const knob = active ? this.stick_pos : base;

		ctx.beginPath();
		ctx.arc(base.x, base.y, STICK_RADIUS * 1.25, 0, TAU);
		ctx.fillStyle = `rgba(255,255,255,${active ? 0.16 : 0.1})`;
		ctx.fill();
		ctx.lineWidth = 2.5;
		ctx.strokeStyle = "rgba(255,255,255,0.35)";
		ctx.stroke();

		ctx.beginPath();
		ctx.arc(knob.x, knob.y, STICK_RADIUS * 0.55, 0, TAU);
		ctx.fillStyle = `rgba(255,255,255,${active ? 0.45 : 0.25})`;
		ctx.fill();
		ctx.lineWidth = 2.0;
		ctx.strokeStyle = "rgba(255,255,255,0.7)";
		ctx.stroke();

		for (const b of this._buttons()) {
			const down = this._is_held(b.id);
			ctx.beginPath();
			ctx.arc(b.pos.x, b.pos.y, b.r, 0, TAU);
			ctx.fillStyle = b.col.withAlpha(down ? 0.55 : 0.22).toCss();
			ctx.fill();
			ctx.lineWidth = 3.0;
			ctx.strokeStyle = b.col.withAlpha(0.95).toCss();
			ctx.stroke();

			const fsize = Math.round(b.r > 36.0 ? 15.0 : 13.0);
			ctx.font = `700 ${fsize}px "Segoe UI", system-ui, sans-serif`;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillStyle = "rgba(255,255,255,0.95)";
			ctx.fillText(b.label, b.pos.x, b.pos.y);
		}
	}
}

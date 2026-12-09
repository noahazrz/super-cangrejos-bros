export const TAU = Math.PI * 2;
export const PI = Math.PI;

export function clamp(v, min, max) {
	return v < min ? min : (v > max ? max : v);
}

export function lerp(a, b, t) {
	return a + (b - a) * t;
}

export function wrapf(value, min, max) {
	const range = max - min;
	if (range === 0) return min;
	return value - range * Math.floor((value - min) / range);
}

export function randiRange(min, max) {
	return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randfRange(min, max) {
	return min + Math.random() * (max - min);
}

export function resPath(path) {
	if (!path) return "";
	return path.startsWith("res://") ? path.slice(6) : path;
}

export function isValidIntString(str) {
	return /^-?\d+$/.test(String(str).trim());
}

export function isTouchDevice() {
	if (typeof window === "undefined") return false;
	return (
		"ontouchstart" in window ||
		(typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) ||
		(window.matchMedia && window.matchMedia("(pointer: coarse)").matches)
	);
}

export class Vector2 {
	constructor(x = 0, y = 0) {
		this.x = x;
		this.y = y;
	}

	clone() {
		return new Vector2(this.x, this.y);
	}

	add(v) {
		return new Vector2(this.x + v.x, this.y + v.y);
	}

	sub(v) {
		return new Vector2(this.x - v.x, this.y - v.y);
	}

	mul(s) {
		return new Vector2(this.x * s, this.y * s);
	}

	div(s) {
		return new Vector2(this.x / s, this.y / s);
	}

	length() {
		return Math.hypot(this.x, this.y);
	}

	distanceTo(v) {
		return Math.hypot(this.x - v.x, this.y - v.y);
	}

	normalized() {
		const len = this.length();
		return len > 1e-8 ? new Vector2(this.x / len, this.y / len) : new Vector2(0, 0);
	}

	limitLength(maxLen) {
		const len = this.length();
		if (len > maxLen && len > 0) {
			return this.mul(maxLen / len);
		}
		return this.clone();
	}

	lerp(to, t) {
		return new Vector2(lerp(this.x, to.x, t), lerp(this.y, to.y, t));
	}

	equals(v) {
		return this.x === v.x && this.y === v.y;
	}
}

export class Rect2 {
	constructor(x = 0, y = 0, w = 0, h = 0) {
		this.position = new Vector2(x, y);
		this.size = new Vector2(w, h);
	}

	get end() {
		return new Vector2(this.position.x + this.size.x, this.position.y + this.size.y);
	}

	getCenter() {
		return new Vector2(this.position.x + this.size.x * 0.5, this.position.y + this.size.y * 0.5);
	}

	intersects(other) {
		return (
			this.position.x < other.position.x + other.size.x &&
			this.position.x + this.size.x > other.position.x &&
			this.position.y < other.position.y + other.size.y &&
			this.position.y + this.size.y > other.position.y
		);
	}

	hasPoint(p) {
		return (
			p.x >= this.position.x &&
			p.x <= this.position.x + this.size.x &&
			p.y >= this.position.y &&
			p.y <= this.position.y + this.size.y
		);
	}

	grow(amount) {
		return new Rect2(
			this.position.x - amount,
			this.position.y - amount,
			this.size.x + amount * 2,
			this.size.y + amount * 2
		);
	}

	equals(other) {
		return (
			this.position.x === other.position.x &&
			this.position.y === other.position.y &&
			this.size.x === other.size.x &&
			this.size.y === other.size.y
		);
	}
}

export class Color {
	constructor(r = 1, g = 1, b = 1, a = 1) {
		this.r = r;
		this.g = g;
		this.b = b;
		this.a = a;
	}

	static fromHex(hex, alpha = 1) {
		let h = String(hex).trim();
		if (h.startsWith("#")) h = h.slice(1);
		if (h.length === 3) {
			h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
		}
		if (h.length === 6) {
			const r = parseInt(h.slice(0, 2), 16) / 255;
			const g = parseInt(h.slice(2, 4), 16) / 255;
			const b = parseInt(h.slice(4, 6), 16) / 255;
			return new Color(r, g, b, alpha);
		}
		if (h.length === 8) {
			const r = parseInt(h.slice(0, 2), 16) / 255;
			const g = parseInt(h.slice(2, 4), 16) / 255;
			const b = parseInt(h.slice(4, 6), 16) / 255;
			const a = parseInt(h.slice(6, 8), 16) / 255;
			return new Color(r, g, b, a * alpha);
		}
		return new Color(1, 1, 1, alpha);
	}

	withAlpha(a) {
		return new Color(this.r, this.g, this.b, a);
	}

	lerp(to, t) {
		return new Color(
			lerp(this.r, to.r, t),
			lerp(this.g, to.g, t),
			lerp(this.b, to.b, t),
			lerp(this.a, to.a, t)
		);
	}

	toCss() {
		const r = Math.round(clamp(this.r, 0, 1) * 255);
		const g = Math.round(clamp(this.g, 0, 1) * 255);
		const b = Math.round(clamp(this.b, 0, 1) * 255);
		return `rgba(${r},${g},${b},${clamp(this.a, 0, 1)})`;
	}
}

Color.WHITE = new Color(1, 1, 1, 1);
Color.BLACK = new Color(0, 0, 0, 1);
Color.RED = new Color(1, 0, 0, 1);
Color.GREEN = new Color(0, 1, 0, 1);
Color.TRANSPARENT = new Color(0, 0, 0, 0);

export class Signal {
	constructor() {
		this._listeners = new Set();
	}

	connect(fn) {
		this._listeners.add(fn);
	}

	disconnect(fn) {
		this._listeners.delete(fn);
	}

	emit(...args) {
		for (const fn of [...this._listeners]) {
			fn(...args);
		}
	}
}

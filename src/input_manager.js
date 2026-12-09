export const JOY_BUTTON_A = 0;
export const JOY_BUTTON_B = 1;
export const JOY_BUTTON_X = 2;
export const JOY_BUTTON_Y = 3;
export const JOY_BUTTON_LEFT_SHOULDER = 4;
export const JOY_BUTTON_RIGHT_SHOULDER = 5;
export const JOY_BUTTON_BACK = 8;
export const JOY_BUTTON_START = 9;
export const JOY_BUTTON_LEFT_STICK = 10;
export const JOY_BUTTON_RIGHT_STICK = 11;
export const JOY_BUTTON_DPAD_UP = 12;
export const JOY_BUTTON_DPAD_DOWN = 13;
export const JOY_BUTTON_DPAD_LEFT = 14;
export const JOY_BUTTON_DPAD_RIGHT = 15;

export const JOY_AXIS_LEFT_X = 0;
export const JOY_AXIS_LEFT_Y = 1;
export const JOY_AXIS_RIGHT_X = 2;
export const JOY_AXIS_RIGHT_Y = 3;

export const DEFAULT_P1_KEYS = {
	left: "KeyA", right: "KeyD", up: "KeyW", down: "KeyS",
	jump: "Space", punch: "KeyY", kick: "KeyU", ultimate: "KeyI",
};

export const DEFAULT_P2_KEYS = {
	left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp", down: "ArrowDown",
	jump: "Numpad0", punch: "KeyL", kick: "Semicolon", ultimate: "KeyK",
};

export const DEFAULT_P1_PAD = {
	left: JOY_BUTTON_DPAD_LEFT, right: JOY_BUTTON_DPAD_RIGHT,
	up: JOY_BUTTON_DPAD_UP, down: JOY_BUTTON_DPAD_DOWN,
	jump: JOY_BUTTON_Y, punch: JOY_BUTTON_X, kick: JOY_BUTTON_A,
	ultimate: JOY_BUTTON_LEFT_SHOULDER,
};

export const DEFAULT_P2_PAD = {
	left: JOY_BUTTON_DPAD_LEFT, right: JOY_BUTTON_DPAD_RIGHT,
	up: JOY_BUTTON_DPAD_UP, down: JOY_BUTTON_DPAD_DOWN,
	jump: JOY_BUTTON_Y, punch: JOY_BUTTON_X, kick: JOY_BUTTON_A,
	ultimate: JOY_BUTTON_LEFT_SHOULDER,
};

export const ACTION_ORDER = ["left", "right", "up", "down", "jump", "punch", "kick", "ultimate"];

export const ACTION_LABELS = {
	left: "Mover Izquierda",
	right: "Mover Derecha",
	up: "Mirar Arriba / Saltar",
	down: "Agacharse / Bajar",
	jump: "Botón Salto (Doble Salto)",
	punch: "Ataque Puño (Dir + Botón)",
	kick: "Ataque Patada (Dir + Botón)",
	ultimate: "Habilidad Definitiva (100%)",
};

export const PAD_DEADZONE = 0.45;

// Global keyboard + virtual touch + mouse state registry
const physicalKeysDown = new Set();
const virtualKeysDown = new Set();
const mouseButtonsDown = new Set();

export function setPhysicalKey(code, down) {
	if (!code) return;
	if (down) physicalKeysDown.add(code);
	else physicalKeysDown.delete(code);
}

export function setVirtualKey(code, down) {
	if (!code) return;
	if (down) virtualKeysDown.add(code);
	else virtualKeysDown.delete(code);
}

export function clearAllKeys() {
	physicalKeysDown.clear();
	virtualKeysDown.clear();
	mouseButtonsDown.clear();
}

export function setMouseButton(btn, down) {
	if (down) mouseButtonsDown.add(btn);
	else mouseButtonsDown.delete(btn);
}

export function isMouseButtonPressed(btn) {
	return mouseButtonsDown.has(btn);
}

export function getConnectedGamepads() {
	if (typeof navigator === "undefined" || !navigator.getGamepads) return [];
	const raw = navigator.getGamepads();
	const out = [];
	if (!raw) return out;
	for (let i = 0; i < raw.length; i++) {
		if (raw[i] && raw[i].connected) {
			out.push(raw[i]);
		}
	}
	return out;
}

export function isJoyButtonPressed(pad, btn) {
	if (!pad || !pad.buttons || btn < 0 || btn >= pad.buttons.length) return false;
	const b = pad.buttons[btn];
	return Boolean(b && (b.pressed || b.value > 0.5));
}

export function getJoyAxis(pad, axis) {
	if (!pad || !pad.axes || axis < 0 || axis >= pad.axes.length) return 0.0;
	return Number(pad.axes[axis]) || 0.0;
}

export class InputManager {
	static DEFAULT_P1_KEYS = DEFAULT_P1_KEYS;
	static DEFAULT_P2_KEYS = DEFAULT_P2_KEYS;
	static DEFAULT_P1_PAD = DEFAULT_P1_PAD;
	static DEFAULT_P2_PAD = DEFAULT_P2_PAD;
	static ACTION_ORDER = ACTION_ORDER;
	static ACTION_LABELS = ACTION_LABELS;
	static PAD_DEADZONE = PAD_DEADZONE;

	static is_key_down(k) {
		if (!k) return false;
		if (k === "Semicolon" || k === "IntlBackslash" || k === "Ñ") {
			return (
				physicalKeysDown.has("Semicolon") ||
				virtualKeysDown.has("Semicolon") ||
				physicalKeysDown.has("KeyÑ") ||
				virtualKeysDown.has("KeyÑ")
			);
		}
		return physicalKeysDown.has(k) || virtualKeysDown.has(k);
	}

	static read_player_inputs(player_idx, keys_map, pad_map) {
		const def_keys = player_idx === 1 ? DEFAULT_P1_KEYS : DEFAULT_P2_KEYS;
		const i = {
			left: InputManager.is_key_down(keys_map.left ?? def_keys.left),
			right: InputManager.is_key_down(keys_map.right ?? def_keys.right),
			up: InputManager.is_key_down(keys_map.up ?? def_keys.up),
			down: InputManager.is_key_down(keys_map.down ?? def_keys.down),
			jump: InputManager.is_key_down(keys_map.jump ?? def_keys.jump),
			punch: InputManager.is_key_down(keys_map.punch ?? def_keys.punch),
			kick: InputManager.is_key_down(keys_map.kick ?? def_keys.kick),
			ultimate: InputManager.is_key_down(keys_map.ultimate ?? def_keys.ultimate),
		};

		const connected = getConnectedGamepads();
		if (connected.length >= player_idx) {
			const pad = connected[player_idx - 1];
			const ax = getJoyAxis(pad, JOY_AXIS_LEFT_X);
			const ay = getJoyAxis(pad, JOY_AXIS_LEFT_Y);
			i.left = i.left || ax < -PAD_DEADZONE || isJoyButtonPressed(pad, pad_map.left ?? JOY_BUTTON_DPAD_LEFT);
			i.right = i.right || ax > PAD_DEADZONE || isJoyButtonPressed(pad, pad_map.right ?? JOY_BUTTON_DPAD_RIGHT);
			i.up = i.up || ay < -PAD_DEADZONE || isJoyButtonPressed(pad, pad_map.up ?? JOY_BUTTON_DPAD_UP);
			i.down = i.down || ay > PAD_DEADZONE || isJoyButtonPressed(pad, pad_map.down ?? JOY_BUTTON_DPAD_DOWN);
			i.jump = i.jump || isJoyButtonPressed(pad, pad_map.jump ?? JOY_BUTTON_Y);
			i.punch = i.punch || isJoyButtonPressed(pad, pad_map.punch ?? JOY_BUTTON_X);
			i.kick = i.kick || isJoyButtonPressed(pad, pad_map.kick ?? JOY_BUTTON_A);
			i.ultimate =
				i.ultimate ||
				isJoyButtonPressed(pad, pad_map.ultimate ?? JOY_BUTTON_LEFT_SHOULDER) ||
				isJoyButtonPressed(pad, JOY_BUTTON_RIGHT_SHOULDER);
		}
		return i;
	}

	static blank_input() {
		return {
			left: false, right: false, up: false, down: false,
			jump: false, punch: false, kick: false, ultimate: false, grab: false,
		};
	}

	static key_name(k) {
		switch (k) {
			case "Space": return "Espacio";
			case "Enter": return "Enter";
			case "NumpadEnter": return "Enter Num";
			case "Escape": return "Esc";
			case "Tab": return "Tab";
			case "Backspace": return "Retroceso";
			case "ArrowLeft": return "← Izquierda";
			case "ArrowRight": return "→ Derecha";
			case "ArrowUp": return "↑ Arriba";
			case "ArrowDown": return "↓ Abajo";
			case "ShiftLeft":
			case "ShiftRight": return "Shift";
			case "ControlLeft":
			case "ControlRight": return "Ctrl";
			case "AltLeft":
			case "AltRight": return "Alt";
			case "Numpad1": return "Numpad 1";
			case "Numpad2": return "Numpad 2";
			case "Numpad3": return "Numpad 3";
			case "Numpad4": return "Numpad 4";
			case "Numpad5": return "Numpad 5";
			case "Numpad6": return "Numpad 6";
			case "Numpad7": return "Numpad 7";
			case "Numpad8": return "Numpad 8";
			case "Numpad9": return "Numpad 9";
			case "Numpad0": return "Numpad 0";
			case "Semicolon":
			case "KeyÑ": return "Ñ";
		}
		const str = String(k || "");
		if (str.startsWith("Key")) return str.slice(3);
		if (str.startsWith("Digit")) return str.slice(5);
		return str || "Ninguna";
	}

	static joy_button_name(btn) {
		switch (btn) {
			case JOY_BUTTON_A: return "Botón A / Cruz";
			case JOY_BUTTON_B: return "Botón B / Círculo";
			case JOY_BUTTON_X: return "Botón X / Cuadrado";
			case JOY_BUTTON_Y: return "Botón Y / Triángulo";
			case JOY_BUTTON_LEFT_SHOULDER: return "LB / L1";
			case JOY_BUTTON_RIGHT_SHOULDER: return "RB / R1";
			case JOY_BUTTON_LEFT_STICK: return "L3 (Stick Izq)";
			case JOY_BUTTON_RIGHT_STICK: return "R3 (Stick Der)";
			case JOY_BUTTON_START: return "START / (+)";
			case JOY_BUTTON_BACK: return "SELECT / (-)";
			case JOY_BUTTON_DPAD_UP: return "D-Pad Arriba";
			case JOY_BUTTON_DPAD_DOWN: return "D-Pad Abajo";
			case JOY_BUTTON_DPAD_LEFT: return "D-Pad Izq";
			case JOY_BUTTON_DPAD_RIGHT: return "D-Pad Der";
		}
		return `Botón ${btn}`;
	}

	static save_settings(config_path, p1_keys, p2_keys, p1_pad, p2_pad, music_muted, debug_boxes, cpu_difficulty = 1) {
		try {
			const data = {
				p1_keys: { ...p1_keys },
				p2_keys: { ...p2_keys },
				p1_pad: { ...p1_pad },
				p2_pad: { ...p2_pad },
				music_muted: Boolean(music_muted),
				debug_boxes: Boolean(debug_boxes),
				cpu_difficulty: Number(cpu_difficulty) | 0,
			};
			window.localStorage.setItem(config_path, JSON.stringify(data));
		} catch {
			// Ignore storage quota / privacy mode errors
		}
	}

	static load_settings(config_path) {
		const res = {
			p1_keys: { ...DEFAULT_P1_KEYS },
			p2_keys: { ...DEFAULT_P2_KEYS },
			p1_pad: { ...DEFAULT_P1_PAD },
			p2_pad: { ...DEFAULT_P2_PAD },
			music_muted: false,
			debug_boxes: false,
			cpu_difficulty: 1,
		};
		try {
			const raw = window.localStorage.getItem(config_path);
			if (!raw) return res;
			const parsed = JSON.parse(raw);
			if (!parsed || typeof parsed !== "object") return res;
			for (const act of ACTION_ORDER) {
				if (parsed.p1_keys && parsed.p1_keys[act]) res.p1_keys[act] = String(parsed.p1_keys[act]);
				if (parsed.p2_keys && parsed.p2_keys[act]) res.p2_keys[act] = String(parsed.p2_keys[act]);
				if (parsed.p1_pad && parsed.p1_pad[act] !== undefined) res.p1_pad[act] = Number(parsed.p1_pad[act]);
				if (parsed.p2_pad && parsed.p2_pad[act] !== undefined) res.p2_pad[act] = Number(parsed.p2_pad[act]);
			}
			if (parsed.music_muted !== undefined) res.music_muted = Boolean(parsed.music_muted);
			if (parsed.debug_boxes !== undefined) res.debug_boxes = Boolean(parsed.debug_boxes);
			if (parsed.cpu_difficulty !== undefined) res.cpu_difficulty = Number(parsed.cpu_difficulty) | 0;
		} catch {
			// Ignore malformed storage
		}
		return res;
	}
}

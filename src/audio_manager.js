import { randfRange } from "./core.js";

const SOUND_DIR = "sounds/";
const SOUND_EXTS = ["wav", "ogg", "mp3"];
const SFX_DB = 0.0;
const MUSIC_DB = -10.0;

// Known bundled sound files to avoid wasteful 404 requests on browsers
const KNOWN_SOUNDS = new Map([
	["block", "sounds/block.wav"],
	["daria_moto", "sounds/daria_moto.wav"],
	["fight", "sounds/fight.wav"],
	["fraga_mace", "sounds/fraga_mace.mp3"],
	["fraga_spear", "sounds/fraga_spear.wav"],
	["hadouken", "sounds/hadouken.wav"],
	["heavy", "sounds/heavy.wav"],
	["hit_heavy", "sounds/hit_heavy.wav"],
	["hit_kick", "sounds/hit_kick.wav"],
	["hit_punch", "sounds/hit_punch.wav"],
	["jump", "sounds/jump.wav"],
	["kick", "sounds/kick.wav"],
	["knockdown", "sounds/knockdown.wav"],
	["ko", "sounds/ko.wav"],
	["noah_tnt", "sounds/noah_tnt.mp3"],
	["menu_back", "sounds/menu_back.wav"],
	["menu_move", "sounds/menu_move.wav"],
	["menu_select", "sounds/menu_select.wav"],
	["punch", "sounds/punch.wav"],
	["ready", "sounds/ready.wav"],
	["ultimate_go", "sounds/ultimate_go.wav"],
	["win", "sounds/win.wav"],
	["yoseryago_boom", "sounds/yoseryago_boom.wav"],
]);

function dbToLinear(db) {
	if (db <= -79) return 0;
	return Math.pow(10, db / 20);
}

export class AudioManager {
	constructor() {
		this.sound_cache = new Map();
		this.loading_promises = new Map();
		this.music_stream = null;
		this.music_source = null;
		this.music_muted = false;
		this.ctx = null;
		this.sfxGain = null;
		this.musicGain = null;
		this.unlocked = false;
	}

	setup() {
		if (typeof window === "undefined") return;
		const AudioCtx = window.AudioContext || window.webkitAudioContext;
		if (!AudioCtx) return;

		if (!this.ctx) {
			this.ctx = new AudioCtx();
			this.sfxGain = this.ctx.createGain();
			this.sfxGain.gain.value = dbToLinear(SFX_DB);
			this.sfxGain.connect(this.ctx.destination);

			this.musicGain = this.ctx.createGain();
			this.musicGain.gain.value = this.music_muted ? 0 : dbToLinear(MUSIC_DB);
			this.musicGain.connect(this.ctx.destination);
		}

		// Preload known sounds lazily
		for (const sname of KNOWN_SOUNDS.keys()) {
			this.get_sound(sname);
		}
	}

	unlock() {
		if (!this.ctx) this.setup();
		if (!this.ctx) return;
		if (this.ctx.state === "suspended") {
			this.ctx.resume().catch(() => {});
		}
		this.unlocked = true;
	}

	async _loadUrl(url) {
		if (!this.ctx) return null;
		try {
			const res = await fetch(url);
			if (!res.ok) return null;
			const buf = await res.arrayBuffer();
			return await this.ctx.decodeAudioData(buf);
		} catch {
			return null;
		}
	}

	get_sound(sname) {
		if (this.sound_cache.has(sname)) {
			return this.sound_cache.get(sname);
		}
		const knownUrl = KNOWN_SOUNDS.get(sname);
		if (!knownUrl) {
			this.sound_cache.set(sname, null);
			return null;
		}
		if (!this.loading_promises.has(sname) && this.ctx) {
			const p = this._loadUrl(knownUrl).then((decoded) => {
				this.sound_cache.set(sname, decoded);
				this.loading_promises.delete(sname);
				return decoded;
			});
			this.loading_promises.set(sname, p);
		}
		return null;
	}

	find_sound(names) {
		for (const n of names) {
			const s = this.get_sound(n);
			if (s != null) return s;
		}
		return null;
	}

	fx_names(f, event, variant = "") {
		const c = String(f.char_name || "").toLowerCase();
		const out = [];
		if (variant !== "") out.push(`${c}_${event}_${variant}`);
		out.push(`${c}_${event}`);
		if (variant !== "") out.push(`${event}_${variant}`);
		out.push(event);
		return out;
	}

	play_sfx(names, volume = 1.0) {
		if (!this.ctx || !this.sfxGain) return;
		if (this.ctx.state === "suspended") return;
		const s = this.find_sound(names);
		if (!s) return;
		try {
			const src = this.ctx.createBufferSource();
			src.buffer = s;
			src.playbackRate.value = randfRange(0.96, 1.04);
			let out = this.sfxGain;
			if (volume !== 1.0) {
				const g = this.ctx.createGain();
				g.gain.value = volume;
				g.connect(this.sfxGain);
				out = g;
			}
			src.connect(out);
			src.start(0);
		} catch {
			// Ignore transient Web Audio playback failures
		}
	}

	update_music(is_fight) {
		if (!this.ctx || !this.musicGain) return;
		const names = is_fight ? ["music_fight", "music"] : ["music_menu", "music"];
		const s = this.find_sound(names);
		if (s === this.music_stream) return;
		this.music_stream = s;
		if (this.music_source) {
			try {
				this.music_source.stop();
			} catch {}
			this.music_source = null;
		}
		if (!s) return;
		try {
			const src = this.ctx.createBufferSource();
			src.buffer = s;
			src.loop = true;
			src.connect(this.musicGain);
			src.start(0);
			this.music_source = src;
		} catch {}
	}

	set_muted(muted) {
		this.music_muted = Boolean(muted);
		if (this.musicGain) {
			this.musicGain.gain.value = this.music_muted ? 0 : dbToLinear(MUSIC_DB);
		}
	}

	toggle_music() {
		this.set_muted(!this.music_muted);
	}
}

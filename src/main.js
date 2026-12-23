import { AudioManager } from "./audio_manager.js";
import { BotAI } from "./bot_ai.js?v=0.13.18";
import {
	Color, PI, Rect2, TAU, Vector2, clamp,
	isTouchDevice, isValidIntString, lerp, randfRange, randiRange, resPath,
} from "./core.js";
import { DiscordRPC } from "./discord_rpc.js";
import { Duel3D } from "./duel3d.js?v=0.13.18";
import { Fighter } from "./fighter.js?v=0.13.18";
import {
	ACTION_ORDER, DEFAULT_P1_KEYS, DEFAULT_P1_PAD, DEFAULT_P2_KEYS, DEFAULT_P2_PAD,
	InputManager, JOY_AXIS_LEFT_X, JOY_AXIS_LEFT_Y, JOY_AXIS_RIGHT_X, JOY_AXIS_RIGHT_Y,
	JOY_BUTTON_A, JOY_BUTTON_B, JOY_BUTTON_BACK, JOY_BUTTON_DPAD_DOWN, JOY_BUTTON_DPAD_LEFT,
	JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_DPAD_UP, JOY_BUTTON_LEFT_SHOULDER, JOY_BUTTON_RIGHT_SHOULDER,
	JOY_BUTTON_START, JOY_BUTTON_X, JOY_BUTTON_Y, PAD_DEADZONE,
	clearAllKeys, getConnectedGamepads, getJoyAxis, isJoyButtonPressed,
	setMouseButton, setPhysicalKey,
} from "./input_manager.js";
import { NetworkManager } from "./network_manager.js";
import { NetworkUI } from "./network_ui.js?v=0.13.18";
import { Renderer2D } from "./renderer2d.js?v=0.13.18";
import { StageData } from "./stage_data.js";
import { TRAINING_DUMMY, TRAINING_OPTIONS } from "./training.js?v=0.13.18";
import { TouchControls } from "./touch_controls.js?v=0.13.18";
import { TypingKeyboard } from "./typing_keyboard.js?v=0.13.18";
import { UIManager } from "./ui_manager.js?v=0.13.18";
import { APP_VERSION, APP_VERSION_LABEL } from "./version.js?v=0.13.18";

const W = 1152.0;
const H = 648.0;
const ROUND_TIME = 5 * 60 * 60;
const CONFIG_PATH = "scb_settings_v1";
const SEL_COLS = 5;
const UT_SOUL_SPEED = 4.2;
const GRAB_KEYS = { 1: "KeyH", 2: "KeyP" };

const THROWS = {
	fwd: { dmg: 8.0, push: 9.0, vy: -5.0 },
	back: { dmg: 9.0, push: 10.0, vy: -5.5 },
	up: { dmg: 7.0, push: 1.5, vy: -11.5 },
	down: { dmg: 6.0, push: 3.5, vy: -3.0, knockdown: true },
};

// Bundled asset sets so missing optional poses don't emit browser 404 errors
const KNOWN_SPRITES = new Set([
	"sprites/alba/alba_crouch.png",
	"sprites/alba/alba_idle.png",
	"sprites/alba/alba_jump.png",
	"sprites/alba/alba_kick.png",
	"sprites/alba/alba_punch.png",
	"sprites/alba/alba_punch_up.png",
	"sprites/alba/alba_walking_1.png",
	"sprites/alba/alba_walking_2.png",
	"sprites/daria/daria_crouch.png",
	"sprites/daria/daria_idle.png",
	"sprites/daria/daria_jump.png",
	"sprites/daria/daria_kick.png",
	"sprites/daria/daria_moto.png",
	"sprites/daria/daria_punch_down.png",
	"sprites/daria/daria_punch.png",
	"sprites/daria/daria_punch_up.png",
	"sprites/daria/daria_walking_1.png",
	"sprites/daria/daria_walking_2.png",
	"sprites/dedin/dedin_attack.png",
	"sprites/dedin/dedin_idle.png",
	"sprites/dedin/dedin_jump.png",
	"sprites/dedin/dedin_kick_down.png",
	"sprites/dedin/dedin_kick.png",
	"sprites/dedin/dedin_kick_up.png",
	"sprites/dedin/dedin_punch_down.png",
	"sprites/dedin/dedin_punch.png",
	"sprites/dedin/dedin_punch_up.png",
	"sprites/dedin/dedin_ultimate.png",
	"sprites/dedin/dedin_walking_1.png",
	"sprites/dedin/dedin_walking_2.png",
	"sprites/fraga/fraga_dash_kick.png",
	"sprites/fraga/fraga_dive_kick.png",
	"sprites/fraga/fraga_idle.png",
	"sprites/fraga/fraga_jump.png",
	"sprites/fraga/fraga_kick.png",
	"sprites/fraga/fraga_kick_up.png",
	"sprites/fraga/fraga_punch_down.png",
	"sprites/fraga/fraga_punch.png",
	"sprites/fraga/fraga_punch_up.png",
	"sprites/fraga/fraga_walking_1.png",
	"sprites/fraga/fraga_walking_2.png",
	"sprites/fraga/hadouken.png",
	"sprites/madeline/madeline_bangs_0.png",
	"sprites/madeline/madeline_bangs_1.png",
	"sprites/madeline/madeline_bangs_2.png",
	"sprites/madeline/madeline_crouch.png",
	"sprites/madeline/madeline_dash_0.png",
	"sprites/madeline/madeline_dash_1.png",
	"sprites/madeline/madeline_dash_2.png",
	"sprites/madeline/madeline_dash_3.png",
	"sprites/madeline/madeline_fall.png",
	"sprites/madeline/madeline_hair.png",
	"sprites/madeline/madeline_hit.png",
	"sprites/madeline/madeline_idle.png",
	"sprites/madeline/madeline_idle_0.png",
	"sprites/madeline/madeline_idle_1.png",
	"sprites/madeline/madeline_idle_2.png",
	"sprites/madeline/madeline_idle_3.png",
	"sprites/madeline/madeline_idle_4.png",
	"sprites/madeline/madeline_idle_5.png",
	"sprites/madeline/madeline_jump.png",
	"sprites/madeline/madeline_kick_down.png",
	"sprites/madeline/madeline_kick.png",
	"sprites/madeline/madeline_kick_up.png",
	"sprites/madeline/madeline_punch_down.png",
	"sprites/madeline/madeline_punch.png",
	"sprites/madeline/madeline_punch_up.png",
	"sprites/madeline/madeline_walk_0.png",
	"sprites/madeline/madeline_walk_1.png",
	"sprites/madeline/madeline_walk_2.png",
	"sprites/madeline/madeline_walk_3.png",
	"sprites/madeline/madeline_walk_4.png",
	"sprites/madeline/madeline_walk_5.png",
	"sprites/madeline/madeline_walking_1.png",
	"sprites/madeline/madeline_walking_2.png",
	"sprites/hollowknight/hollowknight_crouch.png",
	"sprites/hollowknight/hollowknight_fall.png",
	"sprites/hollowknight/hollowknight_hit.png",
	"sprites/hollowknight/hollowknight_idle_0.png",
	"sprites/hollowknight/hollowknight_idle_1.png",
	"sprites/hollowknight/hollowknight_idle_2.png",
	"sprites/hollowknight/hollowknight_idle_3.png",
	"sprites/hollowknight/hollowknight_idle_4.png",
	"sprites/hollowknight/hollowknight_idle_5.png",
	"sprites/hollowknight/hollowknight_idle.png",
	"sprites/hollowknight/hollowknight_jump.png",
	"sprites/hollowknight/hollowknight_kick_air_down.png",
	"sprites/hollowknight/hollowknight_kick_air.png",
	"sprites/hollowknight/hollowknight_kick_air_up.png",
	"sprites/hollowknight/hollowknight_kick_crouch.png",
	"sprites/hollowknight/hollowknight_kick_down.png",
	"sprites/hollowknight/hollowknight_kick.png",
	"sprites/hollowknight/hollowknight_kick_up.png",
	"sprites/hollowknight/hollowknight_portrait.png",
	"sprites/hollowknight/hollowknight_slash_0.png",
	"sprites/hollowknight/hollowknight_slash_1.png",
	"sprites/hollowknight/hollowknight_slash_2.png",
	"sprites/hollowknight/hollowknight_slash_3.png",
	"sprites/hollowknight/hollowknight_slash_4.png",
	"sprites/hollowknight/hollowknight_slash_5.png",
	"sprites/hollowknight/hollowknight_slash_6.png",
	"sprites/hollowknight/hollowknight_slash_7.png",
	"sprites/hollowknight/hollowknight_slash_8.png",
	"sprites/hollowknight/hollowknight_slash_9.png",
	"sprites/hollowknight/hollowknight_slash_10.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_0.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_1.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_2.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_3.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_4.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_5.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_6.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_7.png",
	"sprites/hollowknight/hollowknight_dash_slash_effect_8.png",
	"sprites/hollowknight/hollowknight_slash_down_0.png",
	"sprites/hollowknight/hollowknight_slash_down_1.png",
	"sprites/hollowknight/hollowknight_slash_down_2.png",
	"sprites/hollowknight/hollowknight_slash_down_3.png",
	"sprites/hollowknight/hollowknight_slash_down_4.png",
	"sprites/hollowknight/hollowknight_slash_up_0.png",
	"sprites/hollowknight/hollowknight_slash_up_1.png",
	"sprites/hollowknight/hollowknight_slash_up_2.png",
	"sprites/hollowknight/hollowknight_slash_up_3.png",
	"sprites/hollowknight/hollowknight_slash_up_4.png",
	"sprites/hollowknight/hollowknight_double_jump_0.png",
	"sprites/hollowknight/hollowknight_double_jump_1.png",
	"sprites/hollowknight/hollowknight_double_jump_2.png",
	"sprites/hollowknight/hollowknight_double_jump_3.png",
	"sprites/hollowknight/hollowknight_double_jump_4.png",
	"sprites/hollowknight/hollowknight_punch_air_down.png",
	"sprites/hollowknight/hollowknight_punch_air.png",
	"sprites/hollowknight/hollowknight_punch_air_up.png",
	"sprites/hollowknight/hollowknight_punch_crouch.png",
	"sprites/hollowknight/hollowknight_punch_down.png",
	"sprites/hollowknight/hollowknight_punch.png",
	"sprites/hollowknight/hollowknight_punch_up.png",
	"sprites/hollowknight/hollowknight_special.png",
	"sprites/hollowknight/hollowknight_walk_0.png",
	"sprites/hollowknight/hollowknight_walk_1.png",
	"sprites/hollowknight/hollowknight_walk_2.png",
	"sprites/hollowknight/hollowknight_walk_3.png",
	"sprites/hollowknight/hollowknight_walk_4.png",
	"sprites/hollowknight/hollowknight_walk_5.png",
	"sprites/hollowknight/hollowknight_walking_1.png",
	"sprites/hollowknight/hollowknight_walking_2.png",
	"sprites/hollowknight/hollowknight_walk.png",
	"sprites/noah/noah_anchor.png",
	"sprites/noah/noah_anchor_charged.png",
	"sprites/noah/noah_idle.png",
	"sprites/noah/noah_kick.png",
	"sprites/noah/noah_kick_2.png",
	"sprites/noah/noah_kick_down.png",
	"sprites/noah/noah_particle.png",
	"sprites/noah/noah_punch.png",
	"sprites/noah/noah_punch_down.png",
	"sprites/noah/noah_punch_up.png",
	"sprites/noah/noah_walking_1.png",
	"sprites/noah/noah_walking_2.png",
	"sprites/prieto/prieto_crouch.png",
	"sprites/prieto/prieto_idle.png",
	"sprites/prieto/prieto_jump.png",
	"sprites/prieto/prieto_punch_down.png",
	"sprites/prieto/prieto_punch.png",
	"sprites/prieto/prieto_punch_up.png",
	"sprites/prieto/prieto_walking_1.png",
	"sprites/prieto/prieto_walking_2.png",
	"sprites/prieto/prieto_walk.png",
	"sprites/ultimates/cow.png",
	"sprites/yoseryago/yoseryago_crouch.png",
	"sprites/yoseryago/yoseryago_hit.png",
	"sprites/yoseryago/yoseryago_idle.png",
	"sprites/yoseryago/yoseryago_jump.png",
	"sprites/yoseryago/yoseryago_kick.png",
	"sprites/yoseryago/yoseryago_kick_down.png",
	"sprites/yoseryago/yoseryago_kick_up.png",
	"sprites/yoseryago/yoseryago_portrait.png",
	"sprites/yoseryago/yoseryago_punch.png",
	"sprites/yoseryago/yoseryago_punch_down.png",
	"sprites/yoseryago/yoseryago_punch_up.png",
	"sprites/yoseryago/yoseryago_walking_1.png",
	"sprites/yoseryago/yoseryago_walking_2.png",
]);

const KNOWN_BACKGROUNDS = new Map([
	["aviles", "backgrounds/aviles.png"],
	["barcelona", "backgrounds/barcelona.jpg"],
	["bosque", "backgrounds/bosque.png"],
	["cacho", "backgrounds/cacho.jpg"],
	["candas", "backgrounds/candas.jpg"],
	["carreno_miranda", "backgrounds/carreno_miranda.jpg"],
	["ciudad", "backgrounds/ciudad.png"],
	["delfin", "backgrounds/delfin.png"],
	["desierto", "backgrounds/desierto.png"],
	["dio_escaleras", "backgrounds/dio_escaleras.jpg"],
	["el_pozon", "backgrounds/el_pozon.jpg"],
	["gijon", "backgrounds/gijon.png"],
	["gran_via_madrid", "backgrounds/gran_via_madrid.jpg"],
	["la_rocica", "backgrounds/la_rocica.jpg"],
	["las_vegas", "backgrounds/las_vegas.jpg"],
	["llaranes", "backgrounds/llaranes.jpg"],
	["mondstadt", "backgrounds/mondstadt.jpg"],
	["olot", "backgrounds/olot.jpg"],
	["oviedo", "backgrounds/oviedo.jpg"],
	["oviedo_bares", "backgrounds/oviedo_bares.jpg"],
	["sonia", "backgrounds/sonia.png"],
	["uniovi_ciencias", "backgrounds/uniovi_ciencias.jpg"],
]);

const Page = Object.freeze({
	MODE: 0,
	SELECT: 1,
	STAGE_SELECT: 2,
	FIGHT: 3,
	OPTIONS: 4,
	PAUSE: 5,
	ONLINE_UI: 6,
});

class SuperCangrejosApp {
	constructor() {
		this.W = W;
		this.H = H;
		this.Page = Page;

		this.p1_keys = { ...DEFAULT_P1_KEYS };
		this.p2_keys = { ...DEFAULT_P2_KEYS };
		this.p1_pad = { ...DEFAULT_P1_PAD };
		this.p2_pad = { ...DEFAULT_P2_PAD };

		this.chars = [
			{ name: "FRAGA", color: Color.fromHex("e63946") },
			{ name: "ALBA", color: Color.fromHex("3a86ff") },
			{ name: "DARIA", color: Color.fromHex("2ecc71") },
			{ name: "PRIETO", color: Color.fromHex("ffd166") },
			{ name: "PUJU", color: Color.fromHex("b5179e") },
			{ name: "DEDIN", color: Color.fromHex("ff7b00") },
			{ name: "MADELINE", color: Color.fromHex("ff3b5c") },
			{ name: "HOLLOWKNIGHT", color: Color.fromHex("a9c4df") },
			{ name: "YOSERYAGO", color: Color.fromHex("ff5a36") },
			{ name: "NOAH", color: Color.fromHex("00b4a0") },
			{ name: "11", color: new Color(0.3, 0.3, 0.3) },
			{ name: "12", color: new Color(0.3, 0.3, 0.3) },
			{ name: "13", color: new Color(0.3, 0.3, 0.3) },
			{ name: "14", color: new Color(0.3, 0.3, 0.3) },
			{ name: "15", color: new Color(0.3, 0.3, 0.3) },
			{ name: "16", color: new Color(0.3, 0.3, 0.3) },
			{ name: "17", color: new Color(0.3, 0.3, 0.3) },
			{ name: "18", color: new Color(0.3, 0.3, 0.3) },
			{ name: "19", color: new Color(0.3, 0.3, 0.3) },
			{ name: "20", color: new Color(0.3, 0.3, 0.3) },
		];

		this.stages = StageData.STAGES;
		this.stage_idx = 0;
		this.stage_tick = 0;
		this.stage_wind = 0.0;
		this.active_platforms = StageData.create_active_platforms(this.stages[0], 0);
		this.page = Page.MODE;
		this.previous_page = Page.MODE;
		this.mode_idx = 0;
		this.vs_bot = true;
		this.training = false;
		this.training_focus = -1; // opción del panel elegida con mando (-1 = cerrado)
		this.training_cfg = { dummy: 0, infinite_ult: false };
		this.cpu_difficulty = 1;
		this.CPU_DIFFICULTY_NAMES = ["FÁCIL", "MEDIO", "DIFÍCIL"];
		this.CPU_DIFFICULTY_COLORS = [Color.fromHex("2ecc71"), Color.fromHex("ffd166"), Color.fromHex("ff4d6d")];

		this.p1_idx = 0;
		this.p2_idx = 1;
		this.p1_locked = false;
		this.p2_locked = false;

		this.opt_tab = 0;
		this.opt_row = 0;
		this.rebind_target = null;
		this.pause_idx = 0;

		this.bg_cache = new Map();
		this.sprite_cache = new Map();

		this.p1 = null;
		this.p2 = null;
		this.hitstop = 0;
		this.intro = 0;
		this.time_left = ROUND_TIME;
		this.round_over = false;
		this.over_timer = 0;
		this.result_text = "";
		this.result_idx = 0; // 0 revancha, 1 cambiar luchadores, 2 menú
		// En online, tras el resultado se vuelve automáticamente a elegir personaje.
		this.ONLINE_SELECT_RETURN_FRAMES = 240;
		this.debug_boxes = false;

		this.ultimates_live = [];
		this.undertale = {};
		this.carnaval = {};
		this.duel = {};
		this.duel_3d = null;
		// Online PUJU duel: last input received from the joining player.
		this._remote_duel_input = null;
		this._remote_duel_input_at = 0;
		this.blast_effects = [];
		this.anchors = [];

		// Online: throttling + interpolation for smoother guest experience
		this._net_state_seq = 0;
		this._net_last_applied_seq = -1;
		this._net_send_accum = 0;
		this._net_interp = null;
		this._last_client_input_key = "";
		this._last_client_input_at = 0;

		this.cam_center = new Vector2(768.0, 432.0);
		this.cam_zoom = 0.75;
		this.world_mode = false;

		this.audio = new AudioManager();
		this.music_muted = false;
		this.last_state = new Map();
		this._discord = new DiscordRPC();

		this._padPrevButtons = new Map();
		this._stick_nav_prev = new Map();
		this.network_ui = null;
		this._client_input_queue = [];

		this.stageEl = document.getElementById("stage");
		this.glCanvas = document.getElementById("gl-canvas");
		this.gameCanvas = document.getElementById("game-canvas");
		this.touchCanvas = document.getElementById("touch-canvas");
		this.uiRoot = document.getElementById("ui-root");

		this.ctx = this.gameCanvas.getContext("2d");
		this.renderer = new Renderer2D(this);
		this.ui = new UIManager(this, this.uiRoot);
		this.touchControls = new TouchControls(this, this.touchCanvas, this.stageEl);
		this.yose_keyboard = new TypingKeyboard(this);
		this._yose_pulse = null;

		window.scb_version = APP_VERSION;
		window.scb_version_label = APP_VERSION_LABEL;

		this._lastTime = 0;
		this._accum = 0;
	}

	init() {
		this._load_settings();
		this.audio.setup();
		this._discord_update_menu();
		this._get_sprite("res://sprites/noah/noah_anchor.png");
		this._get_sprite("res://sprites/noah/noah_anchor_charged.png");
		this._get_sprite("res://sprites/noah/noah_particle.png");
		// Vacas de la ulti de ALBA (2 MB): cargadas de antemano para que no salgan como bloques
		this._get_sprite("res://sprites/ultimates/cow.png");
		this._get_sprite("res://sprites/madeline/madeline_bangs_0.png");
		this._get_sprite("res://sprites/madeline/madeline_bangs_1.png");
		this._get_sprite("res://sprites/madeline/madeline_bangs_2.png");
		this._get_sprite("res://sprites/madeline/madeline_hair.png");
		// Preload Hollow Knight nail-slash animation frames so the first swing is
		// fully animated instead of briefly falling back to a static pose.
		for (let i = 0; i < 11; i++) this._get_sprite(`res://sprites/hollowknight/hollowknight_slash_${i}.png`);
		for (const p of ["up", "down"]) {
			for (let i = 0; i < 5; i++) this._get_sprite(`res://sprites/hollowknight/hollowknight_slash_${p}_${i}.png`);
		}
		// Preload the dash-slash impact flash shown when the Knight connects.
		for (let i = 0; i < 9; i++) this._get_sprite(`res://sprites/hollowknight/hollowknight_dash_slash_effect_${i}.png`);
		// Preload the brief Monarch-Wings double-jump flourish.
		for (let i = 0; i < 5; i++) this._get_sprite(`res://sprites/hollowknight/hollowknight_double_jump_${i}.png`);

		NetworkManager.server_disconnected.connect(() => this._on_network_disconnect());
		NetworkManager.message_received.connect((m) => this._on_net_message(m));
		NetworkManager.player_disconnected.connect(() => {
			if (this.page !== Page.MODE && this.page !== Page.ONLINE_UI) {
				NetworkManager.disconnect_game();
				this._on_network_disconnect();
			}
		});

		this._bindBrowserEvents();
		this._resizeCanvas();
		this._setup_fullscreen_button();

		this._lastTime = performance.now();
		const loop = (now) => {
			const dt = Math.min(0.1, Math.max(0, (now - this._lastTime) / 1000.0));
			this._lastTime = now;
			this._accum += dt;

			const step = 1.0 / 60.0;
			let subSteps = 0;
			while (this._accum >= step && subSteps < 6) {
				this._physicsTick(step);
				this._accum -= step;
				subSteps++;
			}

			this._renderFrame();
			requestAnimationFrame(loop);
		};
		requestAnimationFrame(loop);
	}

	_setup_fullscreen_button() {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "fs-btn";
		btn.tabIndex = -1;
		btn.title = "Pantalla completa";
		btn.setAttribute("aria-label", "Pantalla completa");
		btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
		// Keep focus off the button so Enter/Space keep driving the game menu
		btn.addEventListener("mousedown", (e) => e.preventDefault());
		btn.addEventListener("click", () => {
			this.audio.unlock();
			this._toggle_fullscreen();
		});
		this.uiRoot.appendChild(btn);
		this.fs_btn = btn;

		// Touch presses fire on touchstart, where browsers refuse fullscreen: retry on release
		const retry = () => {
			if (!this._fs_pending) return;
			this._fs_pending = false;
			this._toggle_fullscreen();
		};
		window.addEventListener("pointerup", retry);
		window.addEventListener("touchend", retry);

		document.addEventListener("visibilitychange", () => {
			if (!document.hidden && this.page === Page.FIGHT) this._keep_awake();
		});
	}

	_keep_awake() {
		if (!isTouchDevice() || !navigator.wakeLock) return;
		navigator.wakeLock.request("screen").catch(() => {});
	}

	_toast(text) {
		if (this._toast_el) this._toast_el.remove();
		const el = document.createElement("div");
		el.className = "toast";
		el.textContent = text;
		this.uiRoot.appendChild(el);
		this._toast_el = el;
		setTimeout(() => el.remove(), 3500);
	}

	_leave_to_menu() {
		if (NetworkManager.is_online) NetworkManager.disconnect_game();
		if (this.yose_keyboard) this.yose_keyboard.close();
		this._yose_pulse = null;
		this._client_input_queue = [];
		if (this.duel_3d) {
			this.duel_3d.destroy();
			this.duel_3d = null;
		}
		this.duel = {};
		this.undertale = {};
		this.carnaval = {};
		this.rebind_target = null;
		this.page = Page.MODE;
		if (this.yose_keyboard) this.yose_keyboard.refreshLaunch();
		this._discord_update_menu();
	}

	_resizeCanvas() {
		const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
		const tw = Math.round(W * dpr);
		const th = Math.round(H * dpr);
		if (this.gameCanvas.width !== tw || this.gameCanvas.height !== th) {
			this.gameCanvas.width = tw;
			this.gameCanvas.height = th;
		}
		this._dpr = dpr;
	}

	_bindBrowserEvents() {
		window.addEventListener("resize", () => this._resizeCanvas());
		window.addEventListener("blur", () => clearAllKeys());

		const unlockAudio = () => this.audio.unlock();
		window.addEventListener("pointerdown", unlockAudio, { passive: true });
		window.addEventListener("touchstart", unlockAudio, { passive: true });
		window.addEventListener("keydown", unlockAudio, { passive: true });

		window.addEventListener("keydown", (e) => {
			this.audio.unlock();
			if (this.page === Page.ONLINE_UI) return;
			const code = e.code || e.key;
			// YOSERYAGO: el teclado en pantalla captura las letras antes que el juego.
			if (this.yose_keyboard && this.yose_keyboard.handlePhysicalKey(e)) {
				e.preventDefault();
				return;
			}
			if (!e.repeat && this._tryOpenYoseKeyboard(code)) {
				e.preventDefault();
				return;
			}
			// Prevent scrolling / browser shortcuts on game keys
			if (["Space", "Enter", "NumpadEnter", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab", "F1"].includes(code)) {
				e.preventDefault();
			}
			const isRepeat = e.repeat;
			setPhysicalKey(code, true);
			if (!isRepeat) {
				this._handleKeyPress(code, e.altKey);
			}
		});

		window.addEventListener("keyup", (e) => {
			const code = e.code || e.key;
			setPhysicalKey(code, false);
		});

		this.gameCanvas.addEventListener("mousedown", (e) => {
			this.audio.unlock();
			setMouseButton(e.button, true);
		});

		window.addEventListener("mouseup", (e) => {
			setMouseButton(e.button, false);
		});
	}

	_on_network_disconnect() {
		this._client_input_queue = [];
		if (this.page !== Page.MODE && this.page !== Page.ONLINE_UI) {
			this._leave_to_menu();
			this._toast("Se ha perdido la conexión con el rival");
		}
	}

	_save_settings() {
		InputManager.save_settings(CONFIG_PATH, this.p1_keys, this.p2_keys, this.p1_pad, this.p2_pad, this.music_muted, this.debug_boxes, this.cpu_difficulty);
	}

	_load_settings() {
		const s = InputManager.load_settings(CONFIG_PATH);
		this.p1_keys = s.p1_keys;
		this.p2_keys = s.p2_keys;
		this.p1_pad = s.p1_pad;
		this.p2_pad = s.p2_pad;
		this.music_muted = s.music_muted;
		this.debug_boxes = s.debug_boxes;
		this.cpu_difficulty = clamp(s.cpu_difficulty | 0, 0, 2);
		this.audio.set_muted(this.music_muted);
	}

	_discord_update_state() {
		if (this.page === Page.FIGHT) this._discord_update_fight();
		else if (this.page === Page.SELECT || this.page === Page.STAGE_SELECT) this._discord_update_selecting();
		else this._discord_update_menu();
	}

	_discord_update_fight() {
		if (!this.p1 || !this.p2) return;
		const st = this.stages[this.stage_idx];
		const opp = this.p2.char_name || "???";
		const mode = NetworkManager.is_online ? "ONLINE" : (this.vs_bot ? "CPU" : "P2");
		this._discord.update(`⚔️ Luchando en ${st.name}`, `vs ${opp} (${mode}) • ${this.chars[this.p1_idx].name}`);
	}

	_discord_update_selecting() {
		this._discord.update("🎮 Eligiendo personaje...", "Super Cangrejos Bros");
	}

	_discord_update_menu() {
		this._discord.update("📋 En el menú principal", "Super Cangrejos Bros");
	}

	_fx_names(f, event, variant = "") {
		return this.audio.fx_names(f, event, variant);
	}

	_play_sfx(names, volume = 1.0) {
		this.audio.play_sfx(names, volume);
	}

	_update_music() {
		this.audio.update_music(this.page === Page.FIGHT);
	}

	_toggle_music() {
		this.audio.toggle_music();
		this.music_muted = this.audio.music_muted;
	}

	_sound_events(f) {
		const prev = this.last_state.get(f) ?? Fighter.St.IDLE;
		if (f.state !== prev) {
			if (f.state === Fighter.St.PUNCH) this._play_sfx(this._fx_names(f, "punch", f.stance));
			else if (f.state === Fighter.St.KICK) {
				const isFragaAir = f.char_name.toUpperCase() === "FRAGA" && (f.stance === "air_dash" || f.stance === "air_dive");
				if (f.char_name.toUpperCase() === "DARIA") this._play_sfx(["daria_moto"]);
				else if (!isFragaAir) this._play_sfx(this._fx_names(f, "kick", f.stance));
				// los sonidos de lanza/mazo de Fraga se disparan por eventos dedicados
			}
			else if (f.state === Fighter.St.GRAB) this._play_sfx(this._fx_names(f, "punch", "stand"));
			else if (f.state === Fighter.St.JUMP) {
				if (prev === Fighter.St.IDLE || prev === Fighter.St.WALK || prev === Fighter.St.CROUCH) {
					this._play_sfx(this._fx_names(f, "jump"));
				}
			}
		}
		// Fraga: spear al hacer la patada aérea que impulsa (air_dash)
		if ((f.fraga_spear_sfx | 0) > 0) {
			f.fraga_spear_sfx = 0;
			this._play_sfx(["fraga_spear"], 16.0);
		}
		this.last_state.set(f, f.state);
	}

	_get_sprite_url(path) {
		const rel = resPath(path);
		return KNOWN_SPRITES.has(rel) ? `${rel}?v=${APP_VERSION}` : null;
	}

	_get_bg_url(path) {
		if (!path) return "";
		const rel = resPath(path);
		if (!rel) return "";
		const file = rel.split("/").pop() || "";
		const stem = file.replace(/\.[^/.]+$/, "");
		return KNOWN_BACKGROUNDS.get(stem) || rel;
	}

	_get_sprite(path) {
		if (this.sprite_cache.has(path)) {
			const cached = this.sprite_cache.get(path);
			return cached && cached.complete && cached.naturalWidth > 0 ? cached : null;
		}
		const rel = this._get_sprite_url(path);
		if (!rel) {
			this.sprite_cache.set(path, null);
			return null;
		}
		const img = new Image();
		img.src = rel;
		this.sprite_cache.set(path, img);
		return img.complete && img.naturalWidth > 0 ? img : null;
	}

	_get_bg_texture(path) {
		if (!path) return null;
		if (this.bg_cache.has(path)) {
			const cached = this.bg_cache.get(path);
			return cached && cached.complete && cached.naturalWidth > 0 ? cached : null;
		}
		const resolved = this._get_bg_url(path);
		if (!resolved) {
			this.bg_cache.set(path, null);
			return null;
		}
		const img = new Image();
		img.src = resolved;
		this.bg_cache.set(path, img);
		return img.complete && img.naturalWidth > 0 ? img : null;
	}

	_is_yoseryago_active() {
		if (this.page !== Page.FIGHT) return false;
		if (this.carnaval && Object.keys(this.carnaval).length > 0) return false;
		if (this.undertale && Object.keys(this.undertale).length > 0) return false;
		if (this.duel_3d != null) return false;
		if (NetworkManager.is_online) return this._yose_name(NetworkManager.is_host ? this.p1 : this.p2);
		if (this._yose_name(this.p1)) return true;
		return !this.vs_bot && this._yose_name(this.p2);
	}

	_yose_name(f) {
		return Boolean(f) && String(f.char_name || "").toUpperCase() === "YOSERYAGO";
	}

	_yose_keyboard_player() {
		if (NetworkManager.is_online && !NetworkManager.is_host) return 2;
		if (!this._yose_name(this.p1) && !this.vs_bot && this._yose_name(this.p2)) return 2;
		return 1;
	}

	_open_yose_keyboard(mode = "attack") {
		if (!this._is_yoseryago_active() || !this.yose_keyboard) return;
		clearAllKeys();
		this.yose_keyboard.open(mode);
	}

	_tryOpenYoseKeyboard(code) {
		if (!this._is_yoseryago_active() || !this.yose_keyboard) return false;
		// El cliente online lee el dispositivo local con los binds de P1.
		const player = this._yose_keyboard_player();
		const keys = (NetworkManager.is_online || player === 1) ? this.p1_keys : this.p2_keys;
		const attack = code === keys?.punch || code === keys?.kick ||
			code === "KeyY" || code === "KeyU" || code === "KeyT" ||
			code === "Enter" || code === "NumpadEnter";
		const ultimate = code === keys?.ultimate || code === "KeyI";
		if (!attack && !ultimate) return false;
		// Yoseryago: la ulti solo se escribe/lanzar en el chat especial (modo ulti)
		if (ultimate) {
			this._open_yose_keyboard("ulti");
			return true;
		}
		this._open_yose_keyboard("attack");
		// La Y abre el teclado y además cuenta como primera letra de YAGO/YOSER.
		if (code === "KeyY" && this.yose_keyboard.isOpen) this.yose_keyboard._type("y");
		return true;
	}

	_trigger_yose_attack(kind) {
		const player = this._yose_keyboard_player();
		if (kind === "yoseryago") {
			// Ulti de Yoseryago: solo desde este chat especial
			const f = player === 1 ? this.p1 : this.p2;
			if (f && this._yose_name(f) && f.ult_ready && f.ult_ready()) {
				this._yose_pulse = { player, kind: "ultimate", ticks: 2 };
				this._play_sfx(["yoseryago_boom"]);
			} else {
				this._toast?.("ULTI NO LISTA");
			}
			return;
		}
		this._yose_pulse = { player, kind: kind === "yoser" ? "kick" : "punch", ticks: 2 };
		// Sonido de onda expansiva (las ondas de datos de Futaba).
		this._play_sfx(["yoseryago_boom"]);
	}

	_apply_yose_pulse(f, player) {
		if (!this._yose_pulse || this._yose_pulse.player !== player) return;
		if (!f || String(f.char_name || "").toUpperCase() !== "YOSERYAGO") return;
		f.inp[this._yose_pulse.kind] = true;
		this._yose_pulse.ticks -= 1;
		if (this._yose_pulse.ticks <= 0) this._yose_pulse = null;
	}

	_handleKeyPress(k, altPressed = false) {
		if (this.page === Page.ONLINE_UI) return;
		if (k === "YoseOpen") {
			this._open_yose_keyboard("attack");
			return;
		}
		if (k === "YoseUltOpen") {
			this._open_yose_keyboard("ulti");
			return;
		}

		if (this.rebind_target != null) {
			if (k === "Escape") {
				this.rebind_target = null;
				this._play_sfx(["menu_back"]);
				return;
			}
			if (this.rebind_target.device === "keys") {
				const act = this.rebind_target.action;
				if (this.rebind_target.player === 1) this.p1_keys[act] = k;
				else this.p2_keys[act] = k;
				this.rebind_target = null;
				this._save_settings();
				this._play_sfx(["menu_select"]);
				return;
			}
			return;
		}

		if (this.training && this.page === Page.FIGHT && k.startsWith("Digit")) {
			if (this._run_training_option(Number(k.slice(5)) - 1)) return;
		}

		if (k === "F1") {
			this.debug_boxes = !this.debug_boxes;
			this._save_settings();
			return;
		}
		if (k === "KeyM") {
			this._toggle_music();
			this._save_settings();
			return;
		}
		if (k === "F10" || k === "F11" || (k === "Enter" && altPressed)) {
			this._toggle_fullscreen();
			return;
		}

		if (k === "KeyW" || k === "ArrowUp") this._on_nav(1, "up");
		else if (k === "KeyS" || k === "ArrowDown") this._on_nav(1, "down");
		else if (k === "KeyA" || k === "ArrowLeft") this._on_nav(1, "left");
		else if (k === "KeyD" || k === "ArrowRight") this._on_nav(1, "right");

		if (k === "KeyJ" || k === "Space" || k === "Enter" || k === "NumpadEnter" || k === this.p1_keys.punch || k === this.p1_keys.jump) {
			this._on_confirm(1);
		} else if (k === "Numpad1" || k === "Numpad2" || k === "Numpad0" || k === this.p2_keys.punch || k === this.p2_keys.jump) {
			this._on_confirm(2);
		}

		if ((this.page === Page.SELECT && (k === "KeyC" || k === "KeyT" || k === "Tab")) ||
			(this.page === Page.STAGE_SELECT && this.vs_bot && !NetworkManager.is_online && (k === "KeyC" || k === "KeyT"))) {
			this.cpu_difficulty = (this.cpu_difficulty + 1) % 3;
			this._save_settings();
			this._play_sfx(["menu_move"]);
			return;
		}

		if (k === "Escape") this._on_cancel();
		if (k === "Tab" || k === "KeyO") this._on_menu_button();
		if (k === "KeyQ") this._on_tab(-1);
		else if (k === "KeyE") this._on_tab(1);
	}

	_pollGamepads() {
		if (this.page === Page.ONLINE_UI) return;
		const connected = getConnectedGamepads();
		for (let devIdx = 0; devIdx < connected.length; devIdx++) {
			const pad = connected[devIdx];
			const p_id = devIdx === 1 ? 2 : 1;
			const prevBtns = this._padPrevButtons.get(pad.index) || [];

			for (let b = 0; b < pad.buttons.length; b++) {
				const down = isJoyButtonPressed(pad, b);
				const was = Boolean(prevBtns[b]);
				prevBtns[b] = down;

				if (down && !was) {
					if (this.rebind_target != null) {
						if (b === JOY_BUTTON_BACK || b === JOY_BUTTON_START) {
							this.rebind_target = null;
							this._play_sfx(["menu_back"]);
						} else if (this.rebind_target.device === "pad") {
							const act = this.rebind_target.action;
							if (this.rebind_target.player === 1) this.p1_pad[act] = b;
							else this.p2_pad[act] = b;
							this.rebind_target = null;
							this._save_settings();
							this._play_sfx(["menu_select"]);
						}
						continue;
					}

					if (this.training && this.page === Page.FIGHT && this._training_pad_button(b)) continue;

					switch (b) {
						case JOY_BUTTON_DPAD_UP: this._on_nav(p_id, "up"); break;
						case JOY_BUTTON_DPAD_DOWN: this._on_nav(p_id, "down"); break;
						case JOY_BUTTON_DPAD_LEFT: this._on_nav(p_id, "left"); break;
						case JOY_BUTTON_DPAD_RIGHT: this._on_nav(p_id, "right"); break;
						case JOY_BUTTON_A:
							if (this.page !== Page.FIGHT || (this.round_over && this.over_timer > 60)) {
								this._on_confirm(p_id);
							}
							break;
						case JOY_BUTTON_B:
						case JOY_BUTTON_BACK:
							this._on_cancel();
							break;
						case JOY_BUTTON_START:
							this._on_menu_button();
							break;
						case JOY_BUTTON_LEFT_SHOULDER:
							if (this.page === Page.SELECT || (this.page === Page.STAGE_SELECT && this.vs_bot && !NetworkManager.is_online)) {
								this.cpu_difficulty = (this.cpu_difficulty - 1 + 3) % 3;
								this._save_settings();
								this._play_sfx(["menu_move"]);
							} else this._on_tab(-1);
							break;
						case JOY_BUTTON_RIGHT_SHOULDER:
							if (this.page === Page.SELECT || (this.page === Page.STAGE_SELECT && this.vs_bot && !NetworkManager.is_online)) {
								this.cpu_difficulty = (this.cpu_difficulty + 1) % 3;
								this._save_settings();
								this._play_sfx(["menu_move"]);
							} else this._on_tab(1);
							break;
						case JOY_BUTTON_X:
						case JOY_BUTTON_Y:
							if (this.page === Page.SELECT || (this.page === Page.STAGE_SELECT && this.vs_bot && !NetworkManager.is_online)) {
								this.cpu_difficulty = (this.cpu_difficulty + 1) % 3;
								this._save_settings();
								this._play_sfx(["menu_move"]);
							}
							break;
					}
				}
			}
			this._padPrevButtons.set(pad.index, prevBtns);

			// Stick navigation
			if (this.rebind_target == null) {
				const ax = getJoyAxis(pad, JOY_AXIS_LEFT_X);
				const ay = getJoyAxis(pad, JOY_AXIS_LEFT_Y);
				const dir_x = ax > PAD_DEADZONE ? 1 : (ax < -PAD_DEADZONE ? -1 : 0);
				const dir_y = ay > PAD_DEADZONE ? 1 : (ay < -PAD_DEADZONE ? -1 : 0);
				const cur = this._stick_nav_prev.get(pad.index) || { x: 0, y: 0 };
				if (dir_x !== cur.x) {
					if (dir_x > 0) this._on_nav(p_id, "right");
					else if (dir_x < 0) this._on_nav(p_id, "left");
				}
				if (dir_y !== cur.y) {
					if (dir_y > 0) this._on_nav(p_id, "down");
					else if (dir_y < 0) this._on_nav(p_id, "up");
				}
				this._stick_nav_prev.set(pad.index, { x: dir_x, y: dir_y });
			}
		}
	}

	_on_nav(p_id, dir) {
		if (this.training && this.page === Page.FIGHT && this.training_focus >= 0) {
			const step = dir === "up" ? -1 : (dir === "down" ? 1 : 0);
			if (step) {
				const n = TRAINING_OPTIONS.length;
				this.training_focus = (this.training_focus + step + n) % n;
				this._play_sfx(["menu_move"]);
			}
			return;
		}
		if (this.page === Page.FIGHT && this.round_over && this.over_timer > 60 && !NetworkManager.is_online && !this.training) {
			const step = (dir === "up" || dir === "left") ? -1 : ((dir === "down" || dir === "right") ? 1 : 0);
			if (step) {
				this.result_idx = (this.result_idx + step + 3) % 3;
				this._play_sfx(["menu_move"]);
			}
			return;
		}
		if (NetworkManager.is_online && (this.page === Page.SELECT || this.page === Page.STAGE_SELECT)) {
			if (!NetworkManager.is_host) p_id = 2;
			if (NetworkManager.is_host && p_id === 2) return;
			if (!NetworkManager.is_host) {
				NetworkManager.send_message({ type: "menu_nav", p: p_id, dir });
				return;
			}
		}

		switch (this.page) {
			case Page.MODE:
				if (dir === "up" || dir === "left") {
					this.mode_idx = (this.mode_idx - 1 + 6) % 6;
					this._play_sfx(["menu_move"]);
				} else if (dir === "down" || dir === "right") {
					this.mode_idx = (this.mode_idx + 1) % 6;
					this._play_sfx(["menu_move"]);
				}
				break;

			case Page.SELECT: {
				const dx = dir === "right" ? 1 : (dir === "left" ? -1 : 0);
				const dy = dir === "down" ? 1 : (dir === "up" ? -1 : 0);
				if (p_id === 1 && !this.p1_locked) {
					const prev = this.p1_idx;
					this.p1_idx = this._move_cursor(this.p1_idx, dx, dy);
					if (this.p1_idx !== prev) this._play_sfx(["menu_move"]);
				} else if ((p_id === 2 || this.vs_bot) && !this.p2_locked) {
					const prev = this.p2_idx;
					this.p2_idx = this._move_cursor(this.p2_idx, dx, dy);
					if (this.p2_idx !== prev) this._play_sfx(["menu_move"]);
				}
				break;
			}

			case Page.STAGE_SELECT: {
				if (NetworkManager.is_online && !NetworkManager.is_host) return;
				const n = this.stages.length;
				const pageSize = 12;
				const totalPages = Math.max(1, Math.ceil(n / pageSize));
				const page = Math.floor(this.stage_idx / pageSize);
				const local = this.stage_idx % pageSize;
				const col = local % 4;
				const row = Math.floor(local / 4);
				const prev = this.stage_idx;
				if (dir === "left") {
					if (col > 0) this.stage_idx -= 1;
					else {
						const prevPage = (page - 1 + totalPages) % totalPages;
						this.stage_idx = Math.min(n - 1, prevPage * pageSize + row * 4 + 3);
					}
				} else if (dir === "right") {
					if (col < 3 && this.stage_idx + 1 < n) this.stage_idx += 1;
					else {
						const nextPage = (page + 1) % totalPages;
						this.stage_idx = Math.min(n - 1, nextPage * pageSize + row * 4);
					}
				} else if (dir === "up") {
					const nr = (row + 2) % 3;
					this.stage_idx = Math.min(n - 1, page * pageSize + nr * 4 + col);
				} else if (dir === "down") {
					const nr = (row + 1) % 3;
					this.stage_idx = Math.min(n - 1, page * pageSize + nr * 4 + col);
				}
				if (this.stage_idx !== prev) this._play_sfx(["menu_move"]);
				break;
			}

			case Page.PAUSE:
				if (dir === "up" || dir === "left") {
					this.pause_idx = (this.pause_idx - 1 + 4) % 4;
					this._play_sfx(["menu_move"]);
				} else if (dir === "down" || dir === "right") {
					this.pause_idx = (this.pause_idx + 1) % 4;
					this._play_sfx(["menu_move"]);
				}
				break;

			case Page.OPTIONS: {
				const max_r = this.opt_tab <= 3 ? (ACTION_ORDER.length + 2) : 6;
				if (dir === "up") {
					this.opt_row = (this.opt_row - 1 + max_r) % max_r;
					this._play_sfx(["menu_move"]);
				} else if (dir === "down") {
					this.opt_row = (this.opt_row + 1) % max_r;
					this._play_sfx(["menu_move"]);
				} else if (dir === "left") {
					if (this.opt_tab === 4 && this.opt_row === 2) {
						this.cpu_difficulty = (this.cpu_difficulty - 1 + 3) % 3;
						this._save_settings();
						this._play_sfx(["menu_move"]);
					} else {
						this._on_tab(-1);
					}
				} else if (dir === "right") {
					if (this.opt_tab === 4 && this.opt_row === 2) {
						this.cpu_difficulty = (this.cpu_difficulty + 1) % 3;
						this._save_settings();
						this._play_sfx(["menu_move"]);
					} else {
						this._on_tab(1);
					}
				}
				break;
			}
		}

		if (NetworkManager.is_online && NetworkManager.is_host && (this.page === Page.SELECT || this.page === Page.STAGE_SELECT)) {
			this._send_menu_state();
		}
	}

	_on_online_ui_closed() {
		this.network_ui = null;
		this.page = Page.MODE;
		this.mode_idx = 2;
		this._discord_update_menu();
	}

	_on_confirm(p_id) {
		if (NetworkManager.is_online && (this.page === Page.SELECT || this.page === Page.STAGE_SELECT)) {
			if (!NetworkManager.is_host) p_id = 2;
			if (NetworkManager.is_host && p_id === 2) return;
			if (!NetworkManager.is_host) {
				NetworkManager.send_message({ type: "menu_confirm", p: p_id });
				return;
			}
		}

		switch (this.page) {
			case Page.MODE:
				switch (this.mode_idx) {
					case 0:
						this.training = false;
						this.vs_bot = true;
						this._play_sfx(["menu_select"]);
						this._enter_select();
						break;
					case 1:
						this.training = false;
						this.vs_bot = false;
						this._play_sfx(["menu_select"]);
						this._enter_select();
						break;
					case 2:
						this.training = false;
						this._play_sfx(["menu_select"]);
						NetworkManager.wake_server();
						this.page = Page.ONLINE_UI;
						this.vs_bot = false;
						this.network_ui = new NetworkUI(this, this.uiRoot);
						this.network_ui.closed.connect(() => this._on_online_ui_closed());
						break;
					case 3:
						// Entrenamiento: se elige como en VS CPU (luchador, muñeco y escenario)
						this.training = true;
						this.training_focus = -1;
						this.vs_bot = true;
						this._play_sfx(["menu_select"]);
						this._enter_select();
						break;
					case 4:
						this.previous_page = Page.MODE;
						this.page = Page.OPTIONS;
						this.opt_tab = 0;
						this.opt_row = 0;
						this._play_sfx(["menu_select"]);
						break;
					case 5:
						this._quitBrowser();
						break;
				}
				break;

			case Page.SELECT:
				if (p_id === 1) {
					if (this.p1_locked) this.p1_locked = false;
					else if (this.vs_bot || !(this.p2_locked && this.p2_idx === this.p1_idx)) this.p1_locked = true;
					this._play_sfx(["menu_select"]);
				} else if (p_id === 2 && !this.vs_bot) {
					if (this.p2_locked) this.p2_locked = false;
					else if (!(this.p1_locked && this.p1_idx === this.p2_idx)) this.p2_locked = true;
					this._play_sfx(["menu_select"]);
				}

				if (this.p1_locked && (this.vs_bot || this.p2_locked)) {
					if (this.vs_bot && this.p2_idx === this.p1_idx) {
						this.p2_idx = (this.p1_idx + 1) % this.chars.length;
					}
					if (!NetworkManager.is_online || NetworkManager.is_host) {
						this.page = Page.STAGE_SELECT;
						this._play_sfx(["menu_select"]);
					}
				}
				break;

			case Page.STAGE_SELECT:
				this._play_sfx(["menu_select"]);
				if (NetworkManager.is_online && NetworkManager.is_host) {
					NetworkManager.send_message({ type: "start_fight" });
				}
				this._start_fight();
				break;

			case Page.FIGHT:
				if (this.round_over && this.over_timer > 60) {
					if (NetworkManager.is_online) {
						if (NetworkManager.is_host) this._online_return_to_select();
						else NetworkManager.send_message({ type: "request_select" });
					} else if (this.training || this.result_idx === 0) {
						this._play_sfx(["menu_select"]);
						this._start_fight();
					} else if (this.result_idx === 1) {
						this._reset_fight_to_select();
					} else {
						this._play_sfx(["menu_back"]);
						this._leave_to_menu();
					}
				}
				break;

			case Page.PAUSE:
				switch (this.pause_idx) {
					case 0:
						this.page = Page.FIGHT;
						if (this.duel_3d) this.duel_3d.paused = false;
						this._play_sfx(["menu_select"]);
						break;
					case 1:
						this.previous_page = Page.PAUSE;
						this.page = Page.OPTIONS;
						this.opt_tab = 0;
						this.opt_row = 0;
						this._play_sfx(["menu_select"]);
						break;
					case 2:
						if (NetworkManager.is_online && !NetworkManager.is_host) {
							this._toast("Solo el host puede reiniciar el combate");
							break;
						}
						if (NetworkManager.is_online) {
							NetworkManager.send_message({ type: "start_fight" });
						}
						this._start_fight();
						break;
					case 3:
						this._play_sfx(["menu_back"]);
						this._leave_to_menu();
						break;
				}
				break;

			case Page.OPTIONS:
				if (this.opt_tab <= 3) {
					if (this.opt_row < ACTION_ORDER.length) {
						const act = ACTION_ORDER[this.opt_row];
						const player = (this.opt_tab === 0 || this.opt_tab === 1) ? 1 : 2;
						const device = (this.opt_tab === 0 || this.opt_tab === 2) ? "keys" : "pad";
						this.rebind_target = { player, device, action: act };
						this._play_sfx(["menu_select"]);
					} else if (this.opt_row === ACTION_ORDER.length) {
						if (this.opt_tab === 0) this.p1_keys = { ...DEFAULT_P1_KEYS };
						else if (this.opt_tab === 1) this.p1_pad = { ...DEFAULT_P1_PAD };
						else if (this.opt_tab === 2) this.p2_keys = { ...DEFAULT_P2_KEYS };
						else if (this.opt_tab === 3) this.p2_pad = { ...DEFAULT_P2_PAD };
						this._save_settings();
						this._play_sfx(["menu_select"]);
					} else if (this.opt_row === ACTION_ORDER.length + 1) {
						this.page = this.previous_page;
						this._play_sfx(["menu_back"]);
					}
				} else {
					switch (this.opt_row) {
						case 0:
							this._toggle_music();
							this._save_settings();
							this._play_sfx(["menu_select"]);
							break;
						case 1:
							this._toggle_fullscreen();
							this._play_sfx(["menu_select"]);
							break;
						case 2:
							this.cpu_difficulty = (this.cpu_difficulty + 1) % 3;
							this._save_settings();
							this._play_sfx(["menu_select"]);
							break;
						case 3:
							this.debug_boxes = !this.debug_boxes;
							this._save_settings();
							this._play_sfx(["menu_select"]);
							break;
						case 4:
							this.p1_keys = { ...DEFAULT_P1_KEYS };
							this.p2_keys = { ...DEFAULT_P2_KEYS };
							this.p1_pad = { ...DEFAULT_P1_PAD };
							this.p2_pad = { ...DEFAULT_P2_PAD };
							this.debug_boxes = false;
							this.cpu_difficulty = 1;
							this._save_settings();
							this._play_sfx(["menu_select"]);
							break;
						case 5:
							this.page = this.previous_page;
							this._play_sfx(["menu_back"]);
							break;
					}
				}
				break;
		}

		if (NetworkManager.is_online && NetworkManager.is_host && (this.page === Page.SELECT || this.page === Page.STAGE_SELECT)) {
			this._send_menu_state();
		}
	}

	_on_cancel() {
		switch (this.page) {
			case Page.FIGHT:
				if (this.round_over && this.over_timer > 60) {
					if (NetworkManager.is_online) {
						if (NetworkManager.is_host) this._online_return_to_select();
						else NetworkManager.send_message({ type: "request_select" });
					} else {
						this._play_sfx(["menu_back"]);
						this._leave_to_menu();
					}
				}
				break;
			case Page.MODE:
				this._quitBrowser();
				break;
			case Page.SELECT:
				if (NetworkManager.is_online) NetworkManager.disconnect_game();
				this.page = Page.MODE;
				this._play_sfx(["menu_back"]);
				this._discord_update_menu();
				break;
			case Page.STAGE_SELECT:
				if (NetworkManager.is_online && !NetworkManager.is_host) break;
				if (NetworkManager.is_online && NetworkManager.is_host) {
					this.p1_locked = false;
					this.p2_locked = false;
				}
				this.page = Page.SELECT;
				this._play_sfx(["menu_back"]);
				this._discord_update_selecting();
				if (NetworkManager.is_online && NetworkManager.is_host) this._send_menu_state();
				break;
			case Page.PAUSE:
				this.page = Page.FIGHT;
				if (this.duel_3d) this.duel_3d.paused = false;
				this._play_sfx(["menu_select"]);
				break;
			case Page.OPTIONS:
				this.page = this.previous_page;
				this._play_sfx(["menu_back"]);
				break;
		}
	}

	_on_menu_button() {
		switch (this.page) {
			case Page.FIGHT:
				if (this.round_over) break; // no pausar en la pantalla de resultado
				this.previous_page = Page.FIGHT;
				this.page = Page.PAUSE;
				this.pause_idx = 0;
				if (this.duel_3d) this.duel_3d.paused = true;
				this._play_sfx(["menu_select"]);
				break;
			case Page.SELECT:
			case Page.STAGE_SELECT:
				this.previous_page = this.page;
				this.page = Page.OPTIONS;
				this.opt_tab = 0;
				this.opt_row = 0;
				this._play_sfx(["menu_select"]);
				break;
			case Page.PAUSE:
				this.page = Page.FIGHT;
				if (this.duel_3d) this.duel_3d.paused = false;
				this._play_sfx(["menu_select"]);
				break;
		}
	}

	_on_tab(dir) {
		if (this.page === Page.OPTIONS) {
			this.opt_tab = (this.opt_tab + dir + 5) % 5;
			this.opt_row = 0;
			this._play_sfx(["menu_move"]);
		}
	}

	_quitBrowser() {
		this._play_sfx(["menu_back"]);
		try {
			window.close();
		} catch {}
	}

	_grab_held(player_idx) {
		if (InputManager.is_key_down(GRAB_KEYS[player_idx])) return true;
		const pads = getConnectedGamepads();
		if (player_idx - 1 < pads.length) {
			const dev = pads[player_idx - 1];
			return isJoyButtonPressed(dev, JOY_BUTTON_RIGHT_SHOULDER) || isJoyButtonPressed(dev, JOY_BUTTON_LEFT_SHOULDER);
		}
		return false;
	}

	_read_player_inputs(player_idx, keys_map, pad_map) {
		const i = InputManager.read_player_inputs(player_idx, keys_map, pad_map);
		i.grab = this._grab_held(player_idx);
		// YOSERYAGO: la ulti solo se lanza por chat especial (escribir YOSERYAGO), no por botón directo
		const f = (NetworkManager.is_online && !NetworkManager.is_host)
			? this.p2
			: (player_idx === 1 ? this.p1 : this.p2);
		if (f && String(f.char_name || "").toUpperCase() === "YOSERYAGO") {
			i.ultimate = false;
		}
		return i;
	}

	_blank_input() {
		return InputManager.blank_input();
	}

	_key_name(k) {
		return InputManager.key_name(k);
	}

	_joy_button_name(btn) {
		return InputManager.joy_button_name(btn);
	}

	_real_count() {
		let n = 0;
		for (const c of this.chars) {
			if (!isValidIntString(c.name)) n++;
		}
		return n;
	}

	_enter_select() {
		this.p1_idx = 0;
		this.p2_idx = Math.floor(Math.random() * this._real_count());
		this.p1_locked = false;
		this.p2_locked = false;
		this.page = Page.SELECT;
		this._discord_update_selecting();
		if (this.network_ui) {
			this.network_ui.destroy();
			this.network_ui = null;
		}
		if (NetworkManager.is_online && NetworkManager.is_host) this._send_menu_state();
	}

	// Online: limpia el combate y deja a ambos jugadores en la selección de personaje.
	_reset_fight_to_select() {
		this.p1_locked = false;
		this.p2_locked = false;
		this.round_over = false;
		this.over_timer = 0;
		this._yose_pulse = null;
		this._client_input_queue = [];
		this.page = Page.SELECT;
		if (this.yose_keyboard) this.yose_keyboard.close();
		if (this.duel_3d) {
			this.duel_3d.destroy();
			this.duel_3d = null;
		}
		this.duel = {};
		this.undertale = {};
		this.carnaval = {};
		this.hitstop = 0;
		this.blast_effects.length = 0;
		this.anchors = [];
		if (this.p1) this.p1.release_grab();
		if (this.p2) this.p2.release_grab();
		this._play_sfx(["menu_back"]);
		this._discord_update_selecting();
	}

	// Online: el host devuelve a ambos jugadores a la selección de personaje.
	_online_return_to_select() {
		if (!NetworkManager.is_online || !NetworkManager.is_host) return;
		this._reset_fight_to_select();
		NetworkManager.send_message({ type: "return_select" });
		this._send_menu_state();
	}

	// Online: el cliente recibe la orden del host y vuelve a la selección.
	_apply_online_return_to_select() {
		if (!NetworkManager.is_online || NetworkManager.is_host) return;
		this._reset_fight_to_select();
	}

	_toggle_fullscreen() {
		try {
			const doc = document;
			const el = doc.documentElement;
			if (doc.fullscreenElement || doc.webkitFullscreenElement) {
				if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
				else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
				return;
			}
			const request = el.requestFullscreen || el.webkitRequestFullscreen;
			if (!request) {
				this._toast("Este navegador no permite pantalla completa. En iPhone: Compartir → Añadir a pantalla de inicio");
				return;
			}
			if (navigator.userActivation && !navigator.userActivation.isActive) {
				this._fs_pending = true;
				return;
			}
			const lockLandscape = () => {
				if (isTouchDevice()) screen.orientation?.lock?.("landscape")?.catch(() => {});
			};
			const res = request.call(el);
			if (res && res.then) res.then(lockLandscape).catch(() => {});
		} catch {}
	}

	_move_cursor(idx, dx, dy) {
		const n = this.chars.length;
		const rows = Math.ceil(n / SEL_COLS);
		const col = (idx % SEL_COLS + dx + SEL_COLS) % SEL_COLS;
		const row = (Math.floor(idx / SEL_COLS) + dy + rows) % rows;
		const ni = row * SEL_COLS + col;
		return ni < n ? ni : idx;
	}

	_cell_rect(i) {
		const cell_w = 110.0, cell_h = 48.0, gap_x = 8.0, gap_y = 6.0;
		const gw = SEL_COLS * cell_w + (SEL_COLS - 1) * gap_x;
		const ox = (W - gw) * 0.5;
		const oy = 68.0;
		const col = i % SEL_COLS;
		const row = Math.floor(i / SEL_COLS);
		return new Rect2(ox + col * (cell_w + gap_x), oy + row * (cell_h + gap_y), cell_w, cell_h);
	}

	_start_fight() {
		if (this.p1) this.p1.release_grab();
		if (this.p2) this.p2.release_grab();
		this.p1 = new Fighter();
		this.p2 = new Fighter();
		this.p1.color = this.chars[this.p1_idx].color;
		this.p1.char_name = this.chars[this.p1_idx].name;
		this.p2.color = this.chars[this.p2_idx].color;
		this.p2.char_name = this.chars[this.p2_idx].name;
		this.p1.x = 600.0;
		this.p1.y = 500.0;
		this.p1.facing = 1;
		this.p2.x = 936.0;
		this.p2.y = 500.0;
		this.p2.facing = -1;
		this.stage_tick = 0;
		this.stage_wind = 0.0;
		this._sync_stage_platforms();
		this.p1.label = "P1";
		this.p2.label = this.vs_bot ? "CPU" : "P2";
		if (this.training) this.p2.label = "MUÑECO";
		if (NetworkManager.is_online) this.p2.label = "ONLINE";
		this.p1.stocks = Fighter.MAX_STOCKS;
		this.p2.stocks = Fighter.MAX_STOCKS;
		this.p1.damage_percent = 0.0;
		this.p2.damage_percent = 0.0;
		this.p1.ult_charge = 0.0;
		this.p2.ult_charge = 0.0;
		this.p1.invulnerable_timer = 60;
		this.p2.invulnerable_timer = 60;
		this.ultimates_live.length = 0;
		this.undertale = {};
		this.carnaval = {};
		this.duel = {};
		if (this.duel_3d) {
			this.duel_3d.destroy();
			this.duel_3d = null;
		}
		this.blast_effects.length = 0;
		this.anchors = [];
		this.hitstop = 0;
		this.intro = 100;
		this.time_left = ROUND_TIME;
		this.round_over = false;
		this.over_timer = 0;
		this.result_text = "";
		this.result_idx = 0;
		this.last_state.clear();
		this._client_input_queue = [];
		this._yose_pulse = null;
		this._net_interp = null;
		this._net_send_accum = 0;
		this._net_last_applied_seq = -1;
		this._last_client_input_key = "";
		this._last_client_input_at = 0;
		if (this.yose_keyboard) this.yose_keyboard.close();
		this._update_camera(true);
		this._play_sfx(["ready"]);
		this._keep_awake();
		this.page = Page.FIGHT;
		if (this.yose_keyboard) this.yose_keyboard.refreshLaunch();
		this._discord_update_fight();
	}

	_run_training_option(i) {
		const opt = TRAINING_OPTIONS[i];
		if (!opt) return false;
		opt.run(this);
		this._play_sfx(["menu_move"]);
		return true;
	}

	// SELECT abre/cierra el panel; abierto: cruceta o stick, A cambia, B cierra
	_training_pad_button(b) {
		if (b === JOY_BUTTON_BACK) {
			this.training_focus = this.training_focus < 0 ? 0 : -1;
			this._play_sfx(["menu_select"]);
			return true;
		}
		if (this.training_focus < 0 || b === JOY_BUTTON_START) return false;
		if (b === JOY_BUTTON_DPAD_UP) this._on_nav(1, "up");
		else if (b === JOY_BUTTON_DPAD_DOWN) this._on_nav(1, "down");
		else if (b === JOY_BUTTON_A) this._run_training_option(this.training_focus);
		else if (b === JOY_BUTTON_B) {
			this.training_focus = -1;
			this._play_sfx(["menu_back"]);
		}
		return true;
	}

	_dummy_input() {
		const mode = TRAINING_DUMMY[this.training_cfg.dummy];
		if (mode === "CPU") return this._bot_input(this.p2, this.p1);
		const inp = this._blank_input();
		if (mode === "SALTANDO") inp.jump = this.stage_tick % 60 < 8;
		return inp;
	}

	_net_update_interp() {
		if (!this._net_interp || !this.p1 || !this.p2) return;
		const it = this._net_interp;
		const now = performance.now();
		const t = Math.max(0, Math.min(1, (now - it.start) / Math.max(1, it.dur)));
		const ease = t; // linear is fine for short snapshots
		this.p1.x = it.from[0].x + (it.to[0].x - it.from[0].x) * ease;
		this.p1.y = it.from[0].y + (it.to[0].y - it.from[0].y) * ease;
		this.p2.x = it.from[1].x + (it.to[1].x - it.from[1].x) * ease;
		this.p2.y = it.from[1].y + (it.to[1].y - it.from[1].y) * ease;
		if (t >= 1) this._net_interp = null;
	}

	_net_guest_visual_step() {
		// Keep moving platforms/wind visuals smooth between host snapshots.
		if (!NetworkManager.is_online || NetworkManager.is_host) return;
		if (!this.p1 || !this.p2) return;
		if (this.page !== Page.FIGHT && !(this.page === Page.PAUSE) && !(this.page === Page.OPTIONS && this.previous_page === Page.PAUSE)) return;
		if (this.duel_3d || Object.keys(this.undertale).length > 0 || Object.keys(this.carnaval).length > 0) return;
		if (!this.active_platforms || this.active_platforms.length === 0) this._sync_stage_platforms();
		this.stage_tick += 1;
		StageData.update_platforms(this.active_platforms, this.stage_tick);
		this.stage_wind = StageData.compute_wind(this.stages[this.stage_idx], this.stage_tick);
	}

	_physicsTick(delta) {
		this._pollGamepads();
		// An online match can't freeze: keep simulating behind the pause / options menus
		const behindMenu = NetworkManager.is_online && (this.page === Page.PAUSE ||
			(this.page === Page.OPTIONS && this.previous_page === Page.PAUSE));
		if (this.page === Page.FIGHT || behindMenu) {
			if (this.duel_3d) {
				if (this.page === Page.FIGHT) this.duel_3d.step(delta);
				if (NetworkManager.is_online) {
					if (NetworkManager.is_host) this._send_game_state();
					else this._send_duel_input();
				}
			} else {
				this._step_fight();
				if (NetworkManager.is_online && !NetworkManager.is_host) {
					this._net_update_interp();
					this._net_guest_visual_step();
				}
				this._update_camera();
			}
		} else if (NetworkManager.is_online && !NetworkManager.is_host) {
			// keep smoothing if snapshots arrive while not in active fight step
			this._net_update_interp();
			this._net_guest_visual_step();
		}
		this._update_music();
	}

	_renderFrame() {
		if (this.fs_btn) {
			this.fs_btn.hidden = this.page !== Page.MODE;
			this.fs_btn.classList.toggle("is-on", Boolean(document.fullscreenElement || document.webkitFullscreenElement));
		}
		this.renderer.render(this.ctx, this._dpr || 1);
		this.ui.sync();
		this.touchControls.draw(this._dpr || 1);
	}

	_step_fight() {
		const fighting = this.intro <= 45 && !this.round_over;
		const localInput = () => this.page === Page.FIGHT
			? this._read_player_inputs(1, this.p1_keys, this.p1_pad)
			: this._blank_input();
		if (NetworkManager.is_online && !NetworkManager.is_host) {
			if (fighting) {
				this.p2.inp = localInput();
				this._apply_yose_pulse(this.p2, 2);
				this._send_client_input(this.p2.inp);
			}
		}

		if (this.hitstop > 0) {
			this.hitstop -= 1;
			return;
		}
		if (this.intro > 0) {
			this.intro -= 1;
			if (this.intro === 45) this._play_sfx(["fight"]);
		}

		const isClient = NetworkManager.is_online && !NetworkManager.is_host;
		if (Object.keys(this.undertale).length > 0) {
			if (!isClient) {
				this._update_undertale();
				if (NetworkManager.is_online) this._send_game_state();
			} else if (fighting && this.undertale.victim === this.p2) {
				// El cliente (víctima) debe seguir enviando input durante la ulti Undertale
				this.p2.inp = localInput();
				this._send_client_input(this.p2.inp);
			}
			return;
		}
		if (Object.keys(this.carnaval).length > 0) {
			if (!isClient) {
				this._update_carnaval();
				if (NetworkManager.is_online) this._send_game_state();
			} else if (fighting && this.carnaval.victim === this.p2) {
				// El cliente (víctima) debe seguir enviando input durante la ulti Carnaval
				this.p2.inp = localInput();
				this._send_client_input(this.p2.inp);
			}
			return;
		}

		if (Object.keys(this.duel).length > 0) return;

		if (fighting) {
			if (NetworkManager.is_online) {
				if (NetworkManager.is_host) {
					this.p1.inp = localInput();
					if (this._client_input_queue.length > 0) {
						this.p2.inp = this._client_input_queue.shift();
					}
				}
			} else {
				this.p1.inp = this._read_player_inputs(1, this.p1_keys, this.p1_pad);
				this.p2.inp = this.training ? this._dummy_input()
					: (this.vs_bot ? this._bot_input(this.p2, this.p1) : this._read_player_inputs(2, this.p2_keys, this.p2_pad));
			}
			// Con el panel de entrenamiento abierto el luchador no se mueve
			if (this.training && this.training_focus >= 0) this.p1.inp = this._blank_input();
			this._apply_yose_pulse(this.p1, 1);
			if (!NetworkManager.is_online) this._apply_yose_pulse(this.p2, 2);
		} else {
			this.p1.inp = this._blank_input();
			this.p2.inp = this._blank_input();
		}

		if (!NetworkManager.is_online || NetworkManager.is_host) {
			this._step_stage_dynamics(fighting);
			if (this.training && this.training_cfg.infinite_ult) this.p1.ult_charge = 100.0;
			this.p1.tick(this.p2);
			this.p2.tick(this.p1);
			this._separate();
			this._collect_ultimates(this.p1);
			this._collect_ultimates(this.p2);
			this._update_ultimates();
			this._resolve_moto_runover();
			this._update_anchors();
			this._resolve_hits();
			this._resolve_grabs();
			this._check_smash_blast_zones();

			if (NetworkManager.is_online && NetworkManager.is_host) {
				this._send_game_state();
			}
		}

		this._sound_events(this.p1);
		this._sound_events(this.p2);
		if (this.p1.fraga_mace_sfx) { this.p1.fraga_mace_sfx = false; this._play_sfx(["fraga_mace"]); }
		if (this.p2.fraga_mace_sfx) { this.p2.fraga_mace_sfx = false; this._play_sfx(["fraga_mace"]); }

		for (let i = this.blast_effects.length - 1; i >= 0; i--) {
			this.blast_effects[i].t += 1;
			if (this.blast_effects[i].t > 40) this.blast_effects.splice(i, 1);
		}

		if (this.round_over) {
			this.over_timer += 1;
			if (NetworkManager.is_online && NetworkManager.is_host && this.over_timer === 1) {
				this._send_game_state(true);
			}
			if (NetworkManager.is_online && NetworkManager.is_host && this.over_timer > this.ONLINE_SELECT_RETURN_FRAMES) {
				this._online_return_to_select();
			}
		} else if (fighting && !this.training && (!NetworkManager.is_online || NetworkManager.is_host)) {
			this.time_left -= 1;
			if (this.time_left <= 0) {
				this._end_round();
				if (NetworkManager.is_online && NetworkManager.is_host) this._send_game_state(true);
			}
		}
	}

	_on_net_message(m) {
		switch (String(m.type || "")) {
			case "menu_nav":
				if (NetworkManager.is_host) this._host_menu_nav(m.p | 0, String(m.dir));
				break;
			case "menu_confirm":
				if (NetworkManager.is_host) this._host_menu_confirm(m.p | 0);
				break;
			case "menu_state":
				if (!NetworkManager.is_host) this._apply_menu_state(m);
				break;
			case "start_fight":
				if (!NetworkManager.is_host) this._start_fight();
				break;
			case "request_select":
				if (NetworkManager.is_host && this.page === Page.FIGHT && this.round_over && this.over_timer > 60) {
					this._online_return_to_select();
				}
				break;
			case "return_select":
				if (!NetworkManager.is_host) this._apply_online_return_to_select();
				break;
			case "duel_input":
				if (NetworkManager.is_host && this.duel_3d && m.inp && typeof m.inp === "object") {
					this._remote_duel_input = m.inp;
					this._remote_duel_input_at = performance.now();
				}
				break;
			case "client_input":
				if (NetworkManager.is_host && !this.duel_3d && this.p2 && m.inp && typeof m.inp === "object") {
					this._enqueue_client_input(m.inp);
				}
				break;
			case "game_state":
				if (!NetworkManager.is_host) this._apply_game_state(m);
				break;
		}
	}

	_enqueue_client_input(raw) {
		const norm = {
			left: Boolean(raw.left), right: Boolean(raw.right),
			up: Boolean(raw.up), down: Boolean(raw.down),
			jump: Boolean(raw.jump), punch: Boolean(raw.punch),
			kick: Boolean(raw.kick), ultimate: Boolean(raw.ultimate),
			grab: Boolean(raw.grab),
		};
		this._client_input_queue.push(norm);
		while (this._client_input_queue.length > 4) {
			const dropped = this._client_input_queue.shift();
			const next = this._client_input_queue[0];
			for (const k of Object.keys(dropped)) {
				if (dropped[k]) next[k] = true;
			}
		}
	}

	_host_menu_nav(p_id, dir) {
		if (this.page === Page.SELECT) {
			const dx = dir === "right" ? 1 : (dir === "left" ? -1 : 0);
			const dy = dir === "down" ? 1 : (dir === "up" ? -1 : 0);
			if (p_id === 2 && !this.p2_locked) {
				const prev = this.p2_idx;
				this.p2_idx = this._move_cursor(this.p2_idx, dx, dy);
				if (this.p2_idx !== prev) this._play_sfx(["menu_move"]);
			}
			this._send_menu_state();
		}
	}

	_host_menu_confirm(p_id) {
		if (this.page === Page.SELECT && p_id === 2) {
			if (this.p2_locked) this.p2_locked = false;
			else if (!(this.p1_locked && this.p1_idx === this.p2_idx)) this.p2_locked = true;
			this._play_sfx(["menu_select"]);
			if (this.p1_locked && this.p2_locked) {
				this.page = Page.STAGE_SELECT;
				this._play_sfx(["menu_select"]);
			}
			this._send_menu_state();
		}
	}

	_send_client_input(inp) {
		if (!NetworkManager.is_online || NetworkManager.is_host || !inp) return;
		const key = [inp.left,inp.right,inp.up,inp.down,inp.jump,inp.punch,inp.kick,inp.ultimate,inp.grab].map(v => v?1:0).join("");
		const now = performance.now();
		// Send on change, or keepalive every 100ms so host doesn't starve on dropped packets.
		if (this._last_client_input_key === key && (now - (this._last_client_input_at || 0)) < 100) return;
		this._last_client_input_key = key;
		this._last_client_input_at = now;
		NetworkManager.send_message({ type: "client_input", inp });
	}

	_send_menu_state() {
		NetworkManager.send_message({
			type: "menu_state",
			p1i: this.p1_idx, p2i: this.p2_idx, si: this.stage_idx,
			p1l: this.p1_locked, p2l: this.p2_locked,
		});
	}

	_send_client_pick(targetIdx) {
		const n = this.chars.length;
		const rows = Math.ceil(n / SEL_COLS);
		const curCol = this.p2_idx % SEL_COLS;
		const curRow = Math.floor(this.p2_idx / SEL_COLS);
		const targetCol = targetIdx % SEL_COLS;
		const targetRow = Math.floor(targetIdx / SEL_COLS);

		let dx = (targetCol - curCol + SEL_COLS) % SEL_COLS;
		if (dx > SEL_COLS / 2) dx -= SEL_COLS;
		let dy = (targetRow - curRow + rows) % rows;
		if (dy > rows / 2) dy -= rows;

		for (let i = 0; i < Math.abs(dx); i++) {
			NetworkManager.send_message({ type: "menu_nav", p: 2, dir: dx > 0 ? "right" : "left" });
		}
		for (let i = 0; i < Math.abs(dy); i++) {
			NetworkManager.send_message({ type: "menu_nav", p: 2, dir: dy > 0 ? "down" : "up" });
		}
		NetworkManager.send_message({ type: "menu_confirm", p: 2 });
	}

	_apply_menu_state(m) {
		this.p1_idx = m.p1i | 0;
		this.p2_idx = m.p2i | 0;
		this.stage_idx = m.si | 0;
		this.p1_locked = Boolean(m.p1l);
		this.p2_locked = Boolean(m.p2l);
		if (this.p1_locked && this.p2_locked && this.page === Page.SELECT) {
			this.page = Page.STAGE_SELECT;
			this._play_sfx(["menu_select"]);
		} else if (!(this.p1_locked && this.p2_locked) && this.page === Page.STAGE_SELECT) {
			this.page = Page.SELECT;
			this._play_sfx(["menu_back"]);
		}
	}

	_get_fighter_dict(f) {
		return {
			x: f.x, y: f.y, vx: f.vx, vy: f.vy, s: f.state, f: f.frame,
			d: f.damage_percent, st: f.stocks, fa: f.facing, u: f.ult_charge, stn: f.stance,
			ch: f.charging ? 1 : 0, ct: Math.round(f.kick_charge_time * 100) / 100,
			inv: f.invulnerable_timer | 0, hf: f.hit_flash | 0,
			hfx: f.hit_slash_fx | 0, hfxs: f.hit_slash_fx_stance,
			djfx: f.double_jump_fx | 0,
			dc: f.dash_charges | 0,
			ddx: Math.round(f.dash_dir_x * 100) / 100,
			ddy: Math.round(f.dash_dir_y * 100) / 100,
			bt: f.buff_timer | 0,
			mt: f.moto_timer | 0,
			dbt: f.debuff_timer | 0,
			pf: f.pogo_flash | 0,
			og: f.on_ground ? 1 : 0,
			fms: f.fraga_mace_sfx ? 1 : 0,
			fss: (f.fraga_spear_sfx | 0) > 0 ? 1 : 0,
		};
	}

	_send_game_state(force = false) {
		if (!NetworkManager.is_online || !NetworkManager.is_host) return;
		if (!this.p1 || !this.p2) return;
		const interval = (this.duel_3d || Object.keys(this.undertale).length > 0 || Object.keys(this.carnaval).length > 0) ? (1 / 30) : (1 / 20);
		this._net_send_accum += 1 / 60;
		if (!force && this._net_send_accum < interval) return;
		this._net_send_accum = 0;
		this._net_state_seq = (this._net_state_seq + 1) | 0;
		NetworkManager.send_message({
			type: "game_state",
			seq: this._net_state_seq,
			d1: this._get_fighter_dict(this.p1),
			d2: this._get_fighter_dict(this.p2),
			t: this.time_left, i: this.intro, h: this.hitstop,
			r: this.round_over, o: this.over_timer, rt: this.result_text,
			si: this.stage_idx,
			st_t: this.stage_tick,
			ul: this.ultimates_live.map(({ owner, hit_cooldown, ...u }) => ({ ...u, o: owner === this.p1 ? 0 : 1 })),
			ut: this._pack_undertale(),
			cv: this._pack_carnaval(),
			dl: this.duel_3d ? 1 : 0,
			an: this.anchors,
			d3: this.duel_3d ? this.duel_3d.snapshot() : null,
			bl: this.blast_effects.map((b) => ({ x: b.pos.x, y: b.pos.y, o: b.col === this.p1.color ? 0 : 1, t: b.t })),
		});
	}

	_pack_undertale() {
		const u = this.undertale;
		if (!u.owner) return null;
		const xy = (v) => [v.x, v.y];
		return {
			o: u.owner === this.p1 ? 0 : 1, t: u.t, flash: u.flash, soul: xy(u.soul),
			projs: u.projs.map((p) => ({
				pos: xy(p.pos), vel: xy(p.vel), size: xy(p.size), tsz: xy(p.tsz),
				rot: p.rot, warn: p.warn, hit: p.hit,
			})),
		};
	}

	_pack_carnaval() {
		const u = this.carnaval;
		if (!u || !u.owner) return null;
		return {
			o: u.owner === this.p1 ? 0 : 1,
			t: u.t,
			px: u.px,
			py: u.py,
			vx: u.vx,
			vy: u.vy,
			facing: u.facing,
			on_ground: u.on_ground ? 1 : 0,
			flash: u.flash,
			invuln: u.invuln,
			total: u.total_parades,
			spawned: u.spawned,
			passed: u.passed,
			parades: u.parades.map((p) => ({
				id: p.id,
				style: p.style,
				w: p.w,
				h: p.h,
				x: p.x,
				speed: p.speed,
				warn: p.warn,
				hit: p.hit ? 1 : 0,
				phase: p.phase,
			})),
		};
	}

	_apply_world_state(m) {
		const fighters = [this.p1, this.p2];
		const si = m.si | 0;
		if (si !== this.stage_idx && this.stages[si]) {
			this.stage_idx = si;
			this._sync_stage_platforms();
		}
		if (m.st_t !== undefined) {
			this.stage_tick = m.st_t | 0;
			if (!this.active_platforms || this.active_platforms.length === 0) {
				this._sync_stage_platforms();
			} else {
				StageData.update_platforms(this.active_platforms, this.stage_tick);
				this.stage_wind = StageData.compute_wind(this.stages[this.stage_idx], this.stage_tick);
			}
		}
		if (Array.isArray(m.ul)) {
			this.ultimates_live = m.ul.map((u) => ({ ...u, owner: fighters[u.o] }));
		}
		if (Array.isArray(m.an)) {
			const booms = (list) => list.filter((n) => n.boom >= 0).length;
			if (booms(m.an) > booms(this.anchors)) this._play_sfx(["noah_tnt"]);
			this.anchors = m.an;
		}
		if (Array.isArray(m.bl)) {
			this.blast_effects = m.bl.map((b) => ({ pos: new Vector2(b.x, b.y), col: fighters[b.o].color, t: b.t }));
		}
		const vec = (a) => new Vector2(a[0], a[1]);
		if (m.ut) {
			const owner = fighters[m.ut.o];
			this.undertale = {
				owner, victim: fighters[1 - m.ut.o], cfg: Fighter.ultimate_for(owner.char_name),
				t: m.ut.t, flash: m.ut.flash, soul: vec(m.ut.soul),
				box: new Rect2((W - 560.0) * 0.5, 175.0, 560.0, 290.0),
				projs: m.ut.projs.map((p) => ({ ...p, pos: vec(p.pos), vel: vec(p.vel), size: vec(p.size), tsz: vec(p.tsz) })),
			};
		} else {
			this.undertale = {};
		}
		if (m.cv) {
			const owner = fighters[m.cv.o];
			this.carnaval = {
				owner,
				victim: fighters[1 - m.cv.o],
				cfg: Fighter.ultimate_for(owner.char_name),
				t: m.cv.t | 0,
				px: Number(m.cv.px),
				py: Number(m.cv.py),
				vx: Number(m.cv.vx),
				vy: Number(m.cv.vy),
				facing: m.cv.facing | 0,
				on_ground: Boolean(m.cv.on_ground),
				flash: m.cv.flash | 0,
				invuln: m.cv.invuln | 0,
				total_parades: m.cv.total | 0,
				spawned: m.cv.spawned | 0,
				passed: m.cv.passed | 0,
				parades: (m.cv.parades || []).map((p) => ({
					...p,
					hit: Boolean(p.hit),
				})),
			};
			if (this.yose_keyboard) {
				if (this.yose_keyboard.isOpen) this.yose_keyboard.close();
				else this.yose_keyboard.refreshLaunch();
			}
		} else if (Object.keys(this.carnaval).length > 0) {
			this.carnaval = {};
			if (this.yose_keyboard) this.yose_keyboard.refreshLaunch();
		}
		if (m.dl) {
			// Host started PUJU's 3D duel: show it locally and follow its snapshots.
			if (this.page === Page.FIGHT && !this.duel_3d) this._start_remote_puju_duel_3d();
			if (this.duel_3d && m.d3) this.duel_3d.apply_snapshot(m.d3);
			this.duel = { remote: true };
		} else if (this.duel_3d || Object.keys(this.duel).length > 0) {
			if (this.duel_3d) {
				this.duel_3d.destroy();
				this.duel_3d = null;
			}
			this.duel = {};
		}
	}

	_apply_game_state(m) {
		if (!this.p1 || !this.p2) return;
		const seq = (m.seq | 0);
		if (seq && seq <= this._net_last_applied_seq) return;
		if (seq) this._net_last_applied_seq = seq;
		const before = [this.p1, this.p2].map((f) => ({ f, stocks: f.stocks, dmg: f.damage_percent, x: f.x, y: f.y }));
		const prev = before.map((b) => ({ x: b.x, y: b.y }));
		this._apply_fighter_dict(this.p1, m.d1);
		this._apply_fighter_dict(this.p2, m.d2);
		this._apply_world_state(m);
		// The client doesn't simulate hits, so derive their sounds from the state changes
		for (const { f, stocks, dmg } of before) {
			if (f.stocks < stocks) this._play_sfx(this._fx_names(f, "ko"));
			else if (f.damage_percent > dmg) this._play_sfx([...this._fx_names(f, "hurt"), ...this._fx_names(f, "hit")]);
		}
		this.time_left = m.t | 0;
		this.intro = m.i | 0;
		this.hitstop = m.h | 0;
		this.round_over = Boolean(m.r);
		this.over_timer = m.o | 0;
		this.result_text = String(m.rt || "");

		// Interpolate remote visual state on guest to smooth 20/30hz snapshots.
		const now = performance.now();
		const instant = this.round_over || this.intro > 0 || m.dl || m.ut || m.cv || Object.keys(this.undertale).length > 0 || Object.keys(this.carnaval).length > 0;
		if (instant) {
			this._net_interp = null;
			return;
		}
		const from = [ { x: prev[0].x, y: prev[0].y }, { x: prev[1].x, y: prev[1].y } ];
		const to = [ { x: this.p1.x, y: this.p1.y }, { x: this.p2.x, y: this.p2.y } ];
		// If teleport/KO/reset distance is huge, snap.
		const bigJump = Math.hypot(to[0].x - from[0].x, to[0].y - from[0].y) > 260 || Math.hypot(to[1].x - from[1].x, to[1].y - from[1].y) > 260;
		if (bigJump) {
			this._net_interp = null;
			return;
		}
		this._net_interp = {
			start: now,
			dur: 1000 / 20, // matches normal state send rate
			from,
			to,
		};
		// Start from previous visual position to avoid pops.
		this.p1.x = from[0].x; this.p1.y = from[0].y;
		this.p2.x = from[1].x; this.p2.y = from[1].y;
	}

	_apply_fighter_dict(f, d) {
		f.x = Number(d.x); f.y = Number(d.y);
		f.vx = Number(d.vx); f.vy = Number(d.vy);
		f.state = d.s | 0; f.frame = d.f | 0;
		f.damage_percent = Number(d.d); f.stocks = d.st | 0;
		f.facing = d.fa | 0; f.ult_charge = Number(d.u);
		f.stance = String(d.stn);
		f.charging = Boolean(d.ch);
		f.kick_charge_time = Number(d.ct || 0);
		if (d.inv !== undefined) f.invulnerable_timer = d.inv | 0;
		if (d.hfx !== undefined) f.hit_slash_fx = d.hfx | 0;
		if (d.hfxs !== undefined) f.hit_slash_fx_stance = String(d.hfxs);
		if (d.djfx !== undefined) f.double_jump_fx = d.djfx | 0;
		if (d.dc !== undefined) f.dash_charges = d.dc | 0;
		if (d.ddx !== undefined) f.dash_dir_x = Number(d.ddx);
		if (d.ddy !== undefined) f.dash_dir_y = Number(d.ddy);
		if (d.bt !== undefined) f.buff_timer = d.bt | 0;
		if (d.mt !== undefined) f.moto_timer = d.mt | 0;
		if (d.dbt !== undefined) f.debuff_timer = d.dbt | 0;
		if (d.pf !== undefined) f.pogo_flash = d.pf | 0;
		if (d.og !== undefined) f.on_ground = Boolean(d.og);
		if (d.fms !== undefined) f.fraga_mace_sfx = Boolean(d.fms);
		if (d.fss !== undefined) f.fraga_spear_sfx = d.fss ? 2 : 0;
		f.hit_flash = d.hf !== undefined
			? (d.hf | 0)
			: ((f.state === Fighter.St.HIT && f.frame <= 10) ? 1 : 0);
	}

	_check_smash_blast_zones() {
		for (const f of [this.p1, this.p2]) {
			if (f.state === Fighter.St.KO || f.stocks <= 0) continue;
			if (f.check_blast_zones()) this._trigger_ko_blast(f);
		}
	}

	_trigger_ko_blast(f) {
		f.state = Fighter.St.KO;
		if (!this.training) f.stocks -= 1;
		this._play_sfx(this._fx_names(f, "ko"));
		this.hitstop = 15;
		this.blast_effects.push({
			pos: new Vector2(clamp(f.x, 0.0, W), clamp(f.y, 0.0, H)),
			col: f.color,
			t: 0,
		});
		if (f.stocks <= 0) this._end_round();
		else f.reset_fighter(768.0, 320.0);
		if (NetworkManager.is_online && NetworkManager.is_host) this._send_game_state(true);
	}

	_end_round() {
		this.round_over = true;
		this.over_timer = 0;
		if (this.p1.stocks === this.p2.stocks) {
			if (this.p1.damage_percent < this.p2.damage_percent) {
				this.result_text = "P1 GANA (POR MENOR DAÑO)";
				this._play_sfx(this._fx_names(this.p1, "win"));
			} else if (this.p2.damage_percent < this.p1.damage_percent) {
				this.result_text = (this.vs_bot ? "CPU" : "P2") + " GANA (POR MENOR DAÑO)";
				this._play_sfx(this._fx_names(this.p2, "win"));
			} else {
				this.result_text = "¡EMPATE SÚBITO!";
			}
		} else if (this.p1.stocks > this.p2.stocks) {
			this.result_text = "¡P1 GANA EL COMBATE!";
			this._play_sfx(this._fx_names(this.p1, "win"));
		} else {
			this.result_text = (this.vs_bot ? "¡CPU" : "¡P2") + " GANA EL COMBATE!";
			this._play_sfx(this._fx_names(this.p2, "win"));
		}
	}

	_separate() {
		const gs = [Fighter.St.HOLD, Fighter.St.GRABBED, Fighter.St.THROW];
		if (gs.includes(this.p1.state) || gs.includes(this.p2.state)) return;
		if (this.p1.is_down() || this.p2.is_down() || this.p1.is_invulnerable() || this.p2.is_invulnerable()) return;
		if (this.p1.state === Fighter.St.ULTIMATE || this.p2.state === Fighter.St.ULTIMATE) return;
		if (Math.abs(this.p1.y - this.p2.y) > 80.0) return;
		const dx = this.p2.x - this.p1.x;
		const body_w = Fighter.BODY_W * (this.p1.body_scale() + this.p2.body_scale()) * 0.5;
		const overlap = body_w - Math.abs(dx);
		if (overlap > 0.0) {
			const s = dx >= 0.0 ? 1.0 : -1.0;
			this.p1.x -= s * overlap * 0.5;
			this.p2.x += s * overlap * 0.5;
		}
	}

	// NOAH: ancla de reaparición. Patada normal en el suelo la coloca;
	// patada abajo cerca de ella la carga y explota hacia el lado contrario a NOAH.
	_update_anchors() {
		for (let i = this.anchors.length - 1; i >= 0; i--) {
			const an = this.anchors[i];
			if (an.boom >= 0) {
				an.boom += 1;
				if (an.boom > 24) this.anchors.splice(i, 1);
			} else if (an.fuse >= 0) {
				an.fuse -= 1;
				if (an.fuse <= 0) this._explode_anchor(an);
			} else {
				an.life -= 1;
				if (an.life <= 0) this.anchors.splice(i, 1);
			}
			// El ancla se mueve con su plataforma
			const r = this.active_platforms[an.p];
			if (r && an.boom < 0) {
				an.x = r.position.x + an.ox;
				an.y = r.position.y;
			}
		}
		[this.p1, this.p2].forEach((f, o) => {
			const stance = f.kick_event;
			if (!stance) return;
			// La patada normal (suelo o aire) coloca el ancla al acabar el segundo frame
			const air = stance === "air" || stance === "air_side";
			const places = stance === "stand" || air;
			if (places && f.state === Fighter.St.KICK && f.stance === stance) {
				const dt = f.data();
				if (f.frame < dt.startup + dt.active) return;
			} else if (places && !(air && f.on_ground && f.state === Fighter.St.IDLE)) {
				// Patada interrumpida: no se coloca (aterrizar no la interrumpe)
				f.kick_event = "";
				return;
			}
			f.kick_event = "";
			if (this.round_over || f.char_name.toUpperCase() !== "NOAH") return;
			const an = this.anchors.find((n) => n.o === o && n.boom < 0);
			if (!an && places) {
				// En el suelo solo si delante hay suelo; en el aire se queda flotando
				const x = f.x + f.facing * 70.0;
				const p = this.active_platforms.findIndex((r) => Math.abs(r.position.y - f.y) < 2.0 && x >= r.position.x && x <= r.end.x);
				if (p < 0 && f.on_ground) return;
				const r = this.active_platforms[p];
				this.anchors.push({ o, x, y: r ? r.position.y : f.y, p, ox: r ? x - r.position.x : 0, dir: f.facing, life: 300, fuse: -1, boom: -1 });
			} else if (an && an.fuse < 0 && (stance === "crouch" || stance === "down" || stance === "air_down")) {
				// Solo se detona estando cerca
				if (Math.abs(f.x - an.x) > 100.0 || Math.abs(f.y - an.y) > 90.0) return;
				// Explota hacia el lado contrario a donde está NOAH al activarlo
				if (Math.abs(an.x - f.x) > 1.0) an.dir = an.x > f.x ? 1 : -1;
				else an.dir = f.facing;
				an.fuse = 12; // 0,2 s a 60 fps
			}
		});
	}

	_explode_anchor(an) {
		an.boom = 0;
		this._play_sfx(["noah_tnt"]);
		const a = an.o === 0 ? this.p1 : this.p2;
		const d = an.o === 0 ? this.p2 : this.p1;
		const dx = d.x - an.x;
		const dist = Math.hypot(dx, (d.y - 45.0 * d.body_scale()) - (an.y - 28.0));
		// Solo hacia el lado contrario al de activación
		if (!d.can_be_hit() || dx * an.dir < -35.0) return;
		// 30 % muy cerca (<= 50 px), bajando hasta 0 a 200 px
		const k = clamp((200.0 - dist) / 150.0, 0.0, 1.0);
		if (k <= 0.0) return;
		const dmg = 30.0 * k;
		d.damage_percent += dmg;
		d.hit_flash = 10;
		a.add_ult_charge(dmg);
		this.hitstop = 6;
		this._play_sfx(this._fx_names(d, "hurt"));
		if (d.has_armor() && dmg < 20.0) return;
		if (d.state === Fighter.St.HOLD) d.release_grab();
		const pct = d.damage_percent;
		const launch = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(d.weight, 0.4);
		d.state = Fighter.St.HIT;
		d.frame = 0;
		d.on_ground = false;
		d.stun = clamp(10.0 + pct * 0.12, 10.0, 32.0) | 0;
		d.vx = an.dir * (4.0 + 8.0 * k) * launch;
		d.vy = -(3.0 + 4.0 * k) * launch;
	}

	_resolve_hits() {
		for (const [a, d] of [[this.p1, this.p2], [this.p2, this.p1]]) {
			if (a.is_active() && !a.hit_done && d.can_be_hit()) {
				if (a.atk_hits(d.hurtbox())) {
					let atk = a.data();
					const isDive = a.state === Fighter.St.KICK && a.stance === "air_dive";
					if (isDive) {
						// Daño según la altura de la que cae: cerca ≈ 5 %, muy alto ≈ 140 % (curva exponencial)
						const k = clamp((a.y - a.dive_start_y) / Fighter.FRAGA_DIVE_MAX_FALL, 0.0, 1.0);
						atk = { ...atk, dmg: lerp(Fighter.FRAGA_DIVE_MIN_DMG, Fighter.FRAGA_DIVE_MAX_DMG, Math.pow(k, Fighter.FRAGA_DIVE_DMG_EXP)), push: 4.0 + 6.0 * k };
					}
					this._apply_hit(a, d, atk);
					if (isDive) {
						a.fraga_mace_sfx = true;
						// Rebota un poco y termina el picado
						a.state = Fighter.St.JUMP;
						a.vy = -7.0;
						a.vx = 0.0;
						a.frame = 0;
					}
				}
			}
		}
	}

	_apply_hit(a, d, atk) {
		a.hit_done = true;
		this.hitstop = 4;

		// Hollow Knight "pogo": a downward air slash that connects bounces the attacker up.
		if (a.is_hollowknight() && a.stance === "air_down") {
			a.vy = Math.min(a.vy, -13.0);
			a.on_ground = false;
			a.air_attacked = false; // allow chaining consecutive pogos
			a.pogo_flash = 12;
		}

		// Flash the slash effect on every connecting attack.
		a.hit_slash_fx = a.is_hollowknight() ? 12 : 0;
		a.hit_slash_fx_stance = a.stance;

		let raw_dmg = Number(atk.dmg ?? 6);
		if (a.buff_timer > 0) raw_dmg *= 1.8;
		if (a.debuff_timer > 0) raw_dmg *= 0.6;
		if (d.buff_timer > 0) raw_dmg *= 0.5;
		if (d.debuff_timer > 0) raw_dmg *= 1.35;

		const dUp = d.char_name.toUpperCase();
		if (dUp === "PRIETO" || dUp === "YELLOW") raw_dmg *= 0.5;
		else if (dUp === "FRAGA") raw_dmg *= 0.85;

		if (a.kick_charge_damage_mult > 1.0) raw_dmg *= a.kick_charge_damage_mult;

		d.damage_percent += raw_dmg;
		a.add_ult_charge(raw_dmg);

		if (d.has_armor() && raw_dmg < 20.0) {
			d.hit_flash = 6;
			this._play_sfx(this._fx_names(d, "hurt"));
			return;
		}

		const pct = d.damage_percent;
		const base_push = Number(atk.push ?? 6.0) * (1.0 + (a.kick_charge_damage_mult - 1.0) * 0.5);
		const launch_mult = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(d.weight, 0.4);

		this._play_sfx([
			...this._fx_names(d, "hurt"),
			...this._fx_names(d, "hit"),
			...this._fx_names(d, "hit_" + a.attack_kind(), a.stance),
			...this._fx_names(a, "hit_" + a.attack_kind(), a.stance),
		]);
		d.frame = 0;
		d.on_ground = false;
		d.state = Fighter.St.HIT;
		d.stun = clamp(10.0 + pct * 0.12, 10.0, 32.0) | 0;
		d.hit_flash = 10;

		const stance = a.stance;
		const pushDir = (a.is_yoseryago() && Math.abs(d.x - a.x) > 1.0) ? (d.x >= a.x ? 1 : -1) : a.facing;
		const yagoUpHit = a.is_yoseryago() && a.state === Fighter.St.PUNCH && Math.abs(d.x - a.x) < 32.0 && d.y < a.y - 40.0;
		if (stance === "up" || stance === "air_up" || yagoUpHit) {
			d.vx = pushDir * base_push * 0.4 * launch_mult;
			d.vy = -11.5 * launch_mult;
		} else if ((stance === "down" || stance === "crouch" || stance === "air_down" || stance === "air_dive") && !d.on_ground) {
			d.vx = pushDir * base_push * 0.6 * launch_mult;
			d.vy = 8.5 * launch_mult;
		} else if (atk.knockdown) {
			d.state = Fighter.St.KNOCKDOWN;
			d.stun = 0;
			d.vx = pushDir * base_push * launch_mult;
			d.vy = -3.5 * launch_mult;
			this._play_sfx(this._fx_names(d, "knockdown"));
		} else {
			d.vx = pushDir * base_push * launch_mult;
			d.vy = -4.2 * launch_mult;
		}
	}

	_scale_damage(a, d, raw) {
		if (a.buff_timer > 0) raw *= 1.8;
		if (a.debuff_timer > 0) raw *= 0.6;
		if (d.buff_timer > 0) raw *= 0.5;
		if (d.debuff_timer > 0) raw *= 1.35;
		const dUp = d.char_name.toUpperCase();
		if (dUp === "PRIETO" || dUp === "YELLOW") raw *= 0.5;
		else if (dUp === "FRAGA") raw *= 0.85;
		return raw;
	}

	_resolve_grabs() {
		for (const [a, d] of [[this.p1, this.p2], [this.p2, this.p1]]) {
			if (!a.grab_active() || a.hit_done) continue;
			if (d.grab_active()) continue;
			if ((d.on_ground || a.grab_cfg.air_grab) && d.can_be_hit() && a.grab_rect().intersects(d.hurtbox())) {
				this._connect_grab(a, d);
			}
		}

		for (const [a, d] of [[this.p1, this.p2], [this.p2, this.p1]]) {
			if (a.pummel_request) {
				a.pummel_request = false;
				if (a.state === Fighter.St.HOLD && a.grab_target === d) {
					const dmg = this._scale_damage(a, d, Number(a.grab_cfg.pummel_dmg ?? 2.0));
					d.damage_percent += dmg;
					d.hit_flash = 8;
					a.hit_slash_fx = a.is_hollowknight() ? 12 : 0;
					a.hit_slash_fx_stance = "stand";
					a.add_ult_charge(dmg);
					this.hitstop = 3;
					this._play_sfx([...this._fx_names(d, "hurt"), ...this._fx_names(d, "hit")]);
				}
			}
			if (a.throw_pending) {
				a.throw_pending = false;
				if (a.grab_target === d && d.state === Fighter.St.GRABBED) {
					this._apply_throw(a, d, a.throw_kind);
				} else {
					a.release_grab();
					a.state = Fighter.St.IDLE;
				}
				a.throw_kind = "";
			}
		}

		for (const f of [this.p1, this.p2]) {
			if (f.state !== Fighter.St.GRABBED) continue;
			const h = f.grabbed_by;
			if (h == null || h.state !== Fighter.St.HOLD || h.grab_target !== f) {
				if (h != null && h.grab_target === f) h.release_grab();
				if (f.state === Fighter.St.GRABBED) {
					f.state = Fighter.St.IDLE;
					f.frame = 0;
					f.grabbed_by = null;
				}
			} else {
				f.x = h.x + h.facing * Fighter.GRAB_DIST;
				f.y = h.y;
				f.vx = 0.0;
				f.vy = 0.0;
				f.on_ground = h.on_ground;
				f.facing = -h.facing;
			}
		}
	}

	_connect_grab(a, d) {
		a.hit_done = true;
		a.state = Fighter.St.HOLD;
		a.frame = 0;
		a.vx = 0.0;
		a.vy = 0.0;
		a.pummel_cd = 0;
		a.grab_target = d;
		a.hold_timer = Math.floor(Number(a.grab_cfg.hold) + Math.min(d.damage_percent * 0.4, 60.0));
		d.state = Fighter.St.GRABBED;
		d.frame = 0;
		d.stun = 0;
		d.vx = 0.0;
		d.vy = 0.0;
		d.dashing = false;
		d.charging = false;
		d.kick_charge_time = 0.0;
		d.kick_charge_damage_mult = 1.0;
		d.grabbed_by = a;
		this.hitstop = 5;
		this._play_sfx(this._fx_names(d, "hit"));
	}

	_apply_throw(a, d, kind) {
		const t = { ...(THROWS[kind] || THROWS.fwd) };
		const ov = a.grab_cfg.throws || {};
		if (ov[kind]) Object.assign(t, ov[kind]);
		const mult = Number(a.grab_cfg.throw_mult ?? 1.0);
		const dmg = this._scale_damage(a, d, Number(t.dmg) * mult);
		d.damage_percent += dmg;
		a.add_ult_charge(dmg);
		a.release_grab(false);
		this.hitstop = 8;
		a.hit_slash_fx = a.is_hollowknight() ? 12 : 0;
		a.hit_slash_fx_stance = "stand";

		const pct = d.damage_percent;
		const launch_mult = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(d.weight, 0.4);
		const dir = a.facing;
		d.on_ground = false;
		d.frame = 0;
		d.stun = clamp(10.0 + pct * 0.12, 10.0, 32.0) | 0;
		d.hit_flash = 10;
		d.state = Fighter.St.HIT;
		d.vx = dir * Number(t.push) * mult * launch_mult;
		d.vy = Number(t.vy) * launch_mult;
		if (t.knockdown) {
			d.state = Fighter.St.KNOCKDOWN;
			d.stun = 0;
			this._play_sfx(this._fx_names(d, "knockdown"));
		}
		this._play_sfx([...this._fx_names(d, "hurt"), ...this._fx_names(d, "hit")]);
	}

	_sync_stage_platforms() {
		const st = this.stages[this.stage_idx];
		this.active_platforms = StageData.create_active_platforms(st, this.stage_tick);
		this.stage_wind = StageData.compute_wind(st, this.stage_tick);
		if (this.p1) this.p1.platforms = this.active_platforms;
		if (this.p2) this.p2.platforms = this.active_platforms;
	}

	_step_stage_dynamics(applyWind = true) {
		const st = this.stages[this.stage_idx];
		if (!this.active_platforms || this.active_platforms.length === 0) {
			this._sync_stage_platforms();
		}
		this.stage_tick += 1;
		StageData.update_platforms(this.active_platforms, this.stage_tick);
		this.stage_wind = applyWind ? StageData.compute_wind(st, this.stage_tick) : 0.0;

		const noWindStates = [Fighter.St.GRABBED, Fighter.St.KO, Fighter.St.ULTIMATE, Fighter.St.HOLD, Fighter.St.HIT];
		for (const f of [this.p1, this.p2]) {
			if (!f) continue;
			if (f.on_ground && f.state !== Fighter.St.GRABBED && f.state !== Fighter.St.KO && f.state !== Fighter.St.ULTIMATE) {
				for (const r of this.active_platforms) {
					const oldY = r._prevY ?? r.position.y;
					const oldX = r.position.x - (r._dx ?? 0.0);
					if (Math.abs(oldY - f.y) < 1.5 && f.x >= oldX - Fighter.PLAT_EDGE && f.x <= oldX + r.size.x + Fighter.PLAT_EDGE) {
						f.x += (r._dx ?? 0.0);
						f.y = r.position.y;
						break;
					}
				}
			}
			if (applyWind && Math.abs(this.stage_wind) > 0.001 && !noWindStates.includes(f.state)) {
				const factor = f.on_ground ? 0.25 : 1.0;
				f.x += this.stage_wind * factor;
			}
		}
	}

	_bot_input(me, opp) {
		if (me.char_name.toUpperCase() === "NOAH") {
			const o = me === this.p1 ? 0 : 1;
			me.bot_anchor = this.anchors.find((n) => n.o === o && n.boom < 0) || null;
		}
		return BotAI.decide_input(me, opp, this.cpu_difficulty);
	}

	_update_camera(snap = false) {
		const p1_pos = new Vector2(clamp(this.p1.x, 200.0, 1336.0), clamp(this.p1.y - 60.0, 100.0, 700.0));
		const p2_pos = new Vector2(clamp(this.p2.x, 200.0, 1336.0), clamp(this.p2.y - 60.0, 100.0, 700.0));
		const mid = p1_pos.add(p2_pos).mul(0.5);
		const need_w = Math.abs(p1_pos.x - p2_pos.x) + 550.0;
		const need_h = Math.abs(p1_pos.y - p2_pos.y) + 380.0;
		const z = clamp(Math.min(W / need_w, H / need_h), 0.7, 0.95);
		const k = snap ? 1.0 : 0.1;
		this.cam_zoom = lerp(this.cam_zoom, z, k);
		this.cam_center = this.cam_center.lerp(mid, k);
		const hw = W / (2.0 * this.cam_zoom);
		const hh = H / (2.0 * this.cam_zoom);
		this.cam_center.x = clamp(this.cam_center.x, hw - 100.0, Fighter.WORLD_W - hw + 100.0);
		this.cam_center.y = clamp(this.cam_center.y, hh - 100.0, Fighter.WORLD_H - hh + 100.0);
	}

	_collect_ultimates(owner) {
		if (owner.special_request) {
			owner.special_request = false;
			if (owner.char_name.toUpperCase() === "FRAGA") {
				const dir = owner.facing;
				this.ultimates_live.push({
					owner,
					cfg: {
						kind: "fraga_hadouken", cast: 0, speed: 11.5,
						damage: 12.0, push: 7.5, stun: 18, lifetime: 150, radius: 18.0,
					},
					dir, t: 0, kind: "fraga_hadouken",
					x: owner.x + dir * 42.0, y: owner.y - 68.0, home: owner.x,
				});
				this._play_sfx(["hadouken"]);
			}
		}
		if (owner.moto_throw) {
			owner.moto_throw = false;
			const dir = owner.facing;
			this.ultimates_live.push({
				owner,
				cfg: {
					kind: "daria_moto_proj", cast: 0, speed: 13.0, sfx: "daria_moto",
					damage: 11.0, push: 8.0, stun: 18, lifetime: 90, radius: 28.0,
				},
				dir, t: 0, kind: "daria_moto_proj",
				x: owner.x + dir * 50.0, y: owner.y - 45.0, home: owner.x,
			});
		}
		if (!owner.ult_request) return;
		owner.ult_request = false;
		const cfg = Fighter.ultimate_for(owner.char_name);
		if (!cfg || Object.keys(cfg).length === 0) return;

		const dir = (cfg.dir | 0) !== 0 ? (cfg.dir | 0) : owner.facing;
		const length = cfg.length;
		const kind = cfg.kind || "stampede";

		if (kind === "daria_moto") {
			owner.moto_timer = cfg.duration;
			owner.state = owner.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			owner.frame = 0;
			this._play_sfx(["daria_moto"]);
		} else if (kind === "desert_dryer") {
			for (let s_i = 0; s_i < this.stages.length; s_i++) {
				if (this.stages[s_i].id === "desierto") {
					this.stage_idx = s_i;
					break;
				}
			}
			this._sync_stage_platforms();
			owner.buff_timer = cfg.buff_duration ?? 600;
			for (const f of [this.p1, this.p2]) {
				if (f !== owner) f.debuff_timer = cfg.debuff_duration ?? 600;
			}
			this.ultimates_live.push({ owner, cfg, dir, t: 0, kind, home: owner.x });
		} else if (kind === "trans_beam") {
			const reach = Number(cfg.reach ?? 150.0);
			const wave_h = Number(cfg.wave_h ?? 130.0);
			const flags = [];
			const numFlags = cfg.flags ?? 4;
			for (let j = 0; j < numFlags; j++) {
				flags.push({
					dist: 35.0 + j * 40.0, yj: randfRange(80.0, 150.0),
					sc: randfRange(0.8, 1.05), ph: Math.random() * TAU,
				});
			}
			const balloons = [];
			const words = ["¡LUCAS!", "¡VILLALOBOS!"];
			const numBalloons = cfg.balloons ?? 4;
			for (let b_i = 0; b_i < numBalloons; b_i++) {
				balloons.push({
					dist: 40.0 + b_i * 35.0, yj: 130.0 + (b_i % 2) * 35.0,
					word: words[b_i % words.length], sc: randfRange(0.95, 1.15),
					rot: randfRange(-0.14, 0.14), ph: Math.random() * TAU,
				});
			}
			this.ultimates_live.push({
				owner, cfg, dir, t: 0, kind,
				origin_x: owner.x, origin_y: owner.y, reach, wave_h,
				flags, balloons, has_hit: false, home: owner.x,
			});
		} else if (kind === "undertale") {
			const victim = owner === this.p1 ? this.p2 : this.p1;
			victim.vx = 0.0;
			victim.vy = 0.0;
			victim.stun = 0;
			victim.charging = false;
			victim.kick_charge_time = 0.0;
			victim.kick_charge_damage_mult = 1.0;
			if ([Fighter.St.HIT, Fighter.St.GRABBED, Fighter.St.THROW, Fighter.St.GRAB, Fighter.St.HOLD].includes(victim.state)) {
				victim.state = victim.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			}
			const box = new Rect2((W - 560.0) * 0.5, 175.0, 560.0, 290.0);
			this.undertale = {
				owner, victim, cfg, t: 0,
				box, soul: box.getCenter(), projs: [],
				flash: 0, spawn_cd: 0,
			};
		} else if (kind === "carnaval") {
			const victim = owner === this.p1 ? this.p2 : this.p1;
			if (owner.grab_target) owner.release_grab();
			if (victim.grab_target) victim.release_grab();
			victim.vx = 0.0;
			victim.vy = 0.0;
			victim.stun = 0;
			victim.charging = false;
			victim.kick_charge_time = 0.0;
			victim.kick_charge_damage_mult = 1.0;
			if ([Fighter.St.HIT, Fighter.St.GRABBED, Fighter.St.THROW, Fighter.St.GRAB, Fighter.St.HOLD].includes(victim.state)) {
				victim.state = victim.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			}
			if (this.yose_keyboard) {
				if (this.yose_keyboard.isOpen) this.yose_keyboard.close();
				else this.yose_keyboard.refreshLaunch();
			}
			const minP = cfg.min_parades ?? 4;
			const maxP = cfg.max_parades ?? 7;
			const total_parades = randiRange(minP, maxP);
			this.carnaval = {
				owner,
				victim,
				cfg,
				t: 0,
				px: 230.0,
				py: 485.0,
				vx: 0.0,
				vy: 0.0,
				facing: 1,
				on_ground: true,
				air_jumps: 1,
				jump_buf: 0,
				prev_jump: false,
				flash: 0,
				invuln: 0,
				total_parades,
				spawned: 0,
				passed: 0,
				spawn_cd: 18,
				outro: 0,
				parades: [],
			};
		} else if (kind === "duel_1v1") {
			const victim = owner === this.p1 ? this.p2 : this.p1;
			this._start_puju_duel_3d(owner, victim, cfg);
		} else if (kind === "celeste_feather") {
			owner.vx = 0.0;
			owner.vy = 0.0;
			this.ultimates_live.push({
				owner, cfg, dir, t: 0, kind,
				home: owner.x, home_y: owner.y, burst_done: false,
			});
		} else {
			const n = cfg.cows | 0;
			const cows = [];
			for (let i = 0; i < n; i++) {
				let off = 60.0;
				if (i > 0) off = 60.0 + (i / n) * (length - 60.0) + randfRange(-12.0, 12.0);
				cows.push({
					off, yj: i === 0 ? 0.0 : randfRange(0.0, 22.0),
					ph: Math.random() * TAU, sc: randfRange(0.9, 1.0),
				});
			}
			cows.sort((a, b) => a.yj - b.yj);
			this.ultimates_live.push({
				owner, cfg, dir, t: 0, kind, cows,
				home: owner.x, home_y: owner.y, front: dir === 1 ? -20.0 : Fighter.WORLD_W + 20.0,
			});
		}
	}

	_update_ultimates() {
		for (let i = this.ultimates_live.length - 1; i >= 0; i--) {
			const u = this.ultimates_live[i];
			const cfg = u.cfg;
			const owner = u.owner;
			const dir = u.dir;
			const kind = u.kind || "stampede";
			u.t += 1;
			if (u.t < (cfg.cast | 0)) continue;
			if (u.t === (cfg.cast | 0)) this._play_sfx(this._fx_names(owner, "ultimate_go"));

			if (kind === "fraga_hadouken" || kind === "daria_moto_proj") {
				const hs = Number(cfg.speed ?? 11.5);
				u.x = Number(u.x) + dir * hs;
				const radius = Number(cfg.radius ?? 18.0);
				const hitbox = new Rect2(u.x - radius, u.y - radius, radius * 2.0, radius * 2.0);

				if (!u.hit) {
					for (const f of [this.p1, this.p2]) {
						if (f === owner || !f.can_be_hit()) continue;
						if (hitbox.intersects(f.hurtbox())) {
							u.hit = true;
							this._apply_fraga_hadouken_hit(owner, f, cfg);
							break;
						}
					}
				}
				if (u.t >= (cfg.lifetime ?? 150) || u.x < Fighter.STAGE_L - 80.0 || u.x > Fighter.STAGE_R + 80.0) {
					this.ultimates_live.splice(i, 1);
				}
				continue;
			}

			if (kind === "desert_dryer") {
				owner.x = u.home;
				owner.vx = 0.0;
				if (owner.state === Fighter.St.ULTIMATE) {
					owner.state = Fighter.St.IDLE;
					owner.frame = 0;
				}
				this.ultimates_live.splice(i, 1);
				continue;
			}

			if (kind === "duel_1v1") {
				if (owner.state === Fighter.St.ULTIMATE) {
					owner.state = Fighter.St.IDLE;
					owner.frame = 0;
				}
				this.ultimates_live.splice(i, 1);
				continue;
			}

			if (kind === "celeste_feather") {
				const cast = cfg.cast | 0;
				const reach = Number(cfg.reach ?? 170.0);
				if (!u.burst_done) {
					owner.x = u.home;
					owner.y = u.home_y;
					owner.vx = 0.0;
					owner.vy = 0.0;
					u.burst_done = true;
					owner.buff_timer = cfg.buff_duration ?? 660;
					owner.dash_charges = owner.max_dash_charges();
					for (const f of [this.p1, this.p2]) {
						if (f === owner || !f.can_be_hit()) continue;
						const ddx = f.x - owner.x;
						const ddy = (f.y - 54.0) - (owner.y - 54.0);
						if (Math.hypot(ddx, ddy) <= reach) {
							const pushDir = ddx >= 0.0 ? 1.0 : -1.0;
							const pct = f.damage_percent;
							const launch_mult = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(f.weight, 0.4);
							f.damage_percent += 22.0;
							f.vx = pushDir * 15.0 * launch_mult;
							f.vy = -9.0 * launch_mult;
							f.on_ground = false;
							f.state = Fighter.St.HIT;
							f.stun = 24;
							f.hit_flash = 10;
							this.hitstop = 8;
							this._play_sfx(this._fx_names(f, "hit"));
						}
					}
					if (owner.state === Fighter.St.ULTIMATE) {
						owner.state = owner.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
						owner.frame = 0;
					}
				}
				if (u.t >= cast + 24) {
					this.ultimates_live.splice(i, 1);
				}
				continue;
			}

			if (kind === "trans_beam") {
				const reach = Number(cfg.reach ?? 150.0);
				const wave_h = Number(cfg.wave_h ?? 130.0);
				const duration = cfg.duration ?? 42;
				const ox = Number(u.origin_x);
				const oy = Number(u.origin_y ?? owner.y);
				owner.x = ox;
				owner.y = oy;
				owner.vx = 0.0;
				owner.vy = 0.0;

				if (!u.has_hit) {
					const rx = Math.min(ox, ox + dir * reach);
					const hit_rect = new Rect2(rx, oy - wave_h, reach, wave_h);
					for (const f of [this.p1, this.p2]) {
						if (f === owner || !f.can_be_hit()) continue;
						if (hit_rect.intersects(f.hurtbox())) {
							u.has_hit = true;
							f.damage_percent += 90.0;
							f.vx = dir * 28.0;
							f.vy = -18.0;
							f.state = Fighter.St.HIT;
							f.stun = 35;
							f.hit_flash = 12;
							this.hitstop = 20;
							this._play_sfx(this._fx_names(f, "knockdown"));
						}
					}
				}
				if (u.t >= (cfg.cast | 0) + duration) {
					if (owner.state === Fighter.St.ULTIMATE) {
						owner.state = Fighter.St.IDLE;
						owner.frame = 0;
					}
					this.ultimates_live.splice(i, 1);
				}
				continue;
			}

			u.front += dir * Number(cfg.speed);
			const front = u.front;
			const length = cfg.length;
			owner.x = clamp(front - dir * 60.0, 200.0, 1336.0);
			owner.y = Number(u.home_y ?? owner.y);
			owner.vx = 0.0;
			owner.vy = 0.0;

			const hit_h = Number(cfg.wave_h ?? cfg.cow_h ?? 80.0);
			const rx = Math.min(front, front - dir * length);
			const hit_rect = new Rect2(rx, 600.0 - hit_h, length, hit_h);
			if (!u.hit_cooldown) u.hit_cooldown = new Map();
			for (const f of [this.p1, this.p2]) {
				if (f === owner || !f.can_be_hit()) continue;
				const cd = u.hit_cooldown.get(f) ?? 0;
				if (cd > 0) {
					u.hit_cooldown.set(f, cd - 1);
					continue;
				}
				if (hit_rect.intersects(f.hurtbox())) {
					u.hit_cooldown.set(f, 45);
					f.damage_percent += 85.0;
					f.vx = dir * 24.0;
					f.vy = -15.0;
					f.state = Fighter.St.HIT;
					f.stun = 30;
					f.hit_flash = 12;
					this.hitstop = 12;
					this._play_sfx(this._fx_names(f, "knockdown"));
				}
			}

			const done = dir === 1 ? (front - length > Fighter.WORLD_W + 60.0) : (front + length < -60.0);
			if (done) {
				if (owner.state === Fighter.St.ULTIMATE) {
					owner.state = Fighter.St.IDLE;
					owner.frame = 0;
				}
				owner.x = u.home;
				owner.y = Number(u.home_y ?? owner.y);
				owner.vx = 0.0;
				owner.vy = 0.0;
				this.ultimates_live.splice(i, 1);
			}
		}
	}

	// DARIA en modo moto: si su hitbox toca a otro personaje, lo atropella
	_resolve_moto_runover() {
		for (const [a, d] of [[this.p1, this.p2], [this.p2, this.p1]]) {
			if (a.moto_timer <= 0 || a.char_name.toUpperCase() !== "DARIA") continue;
			if ((a.moto_hit_cd | 0) > 0 || !d.can_be_hit()) continue;
			if (!a.hurtbox().intersects(d.hurtbox())) continue;

			a.moto_hit_cd = 45; // evita atropellar en todos los frames seguidos
			d.damage_percent = clamp(d.damage_percent + 50.0, 0.0, 999.0);

			const dir = d.x !== a.x ? Math.sign(d.x - a.x) : a.facing;
			const pct = d.damage_percent;
			const launch_mult = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(d.weight, 0.4);
			d.frame = 0;
			d.on_ground = false;
			d.state = Fighter.St.HIT;
			d.stun = clamp(20 + pct * 0.08, 20.0, 40.0) | 0;
			d.hit_flash = 12;
			d.vx = dir * 9.0 * launch_mult;
			d.vy = -10.0 * launch_mult;
			this.hitstop = 8;
			this._play_sfx(["daria_moto", ...this._fx_names(d, "hurt")]);
		}
	}

	_apply_fraga_hadouken_hit(a, d, cfg) {
		let raw_dmg = Number(cfg.damage ?? 12.0);
		if (a.buff_timer > 0) raw_dmg *= 1.8;
		if (a.debuff_timer > 0) raw_dmg *= 0.6;
		if (d.buff_timer > 0) raw_dmg *= 0.5;
		if (d.debuff_timer > 0) raw_dmg *= 1.35;
		const dUp = d.char_name.toUpperCase();
		if (dUp === "PRIETO" || dUp === "YELLOW") raw_dmg *= 0.5;
		else if (dUp === "FRAGA") raw_dmg *= 0.85;

		d.damage_percent += raw_dmg;
		a.add_ult_charge(raw_dmg);

		if (d.has_armor() && raw_dmg < 20.0) {
			d.hit_flash = 6;
			this._play_sfx(this._fx_names(d, "hurt"));
			return;
		}

		const pct = d.damage_percent;
		const push = Number(cfg.push ?? 7.5);
		const launch_mult = (0.65 + pct * 0.013 + pct * pct * 3.5e-5) / Math.max(d.weight, 0.4);
		d.frame = 0;
		d.on_ground = false;
		d.state = Fighter.St.HIT;
		d.stun = clamp(Number(cfg.stun ?? 18) + pct * 0.08, 12.0, 30.0) | 0;
		d.hit_flash = 10;
		d.vx = a.facing * push * launch_mult;
		d.vy = -4.8 * launch_mult;
		this.hitstop = 5;
		this._play_sfx(cfg.sfx ? [cfg.sfx] : [...this._fx_names(d, "hurt"), ...this._fx_names(d, "hit"), ...this._fx_names(d, "hit_kick", "stand")]);
	}

	_clamp_soul(p, box) {
		return new Vector2(
			clamp(p.x, box.position.x + 9.0, box.end.x - 9.0),
			clamp(p.y, box.position.y + 9.0, box.end.y - 9.0)
		);
	}

	_spawn_undertale_proj(u) {
		const cfg = u.cfg;
		const box = u.box;
		const soul = u.soul;
		const scale = Number(cfg.proj_scale ?? 0.2);
		const tsz = new Vector2(500.0 * scale, 1000.0 * scale);
		const spd = Number(cfg.proj_speed ?? 6.0);
		const aim = Math.random() < 0.6;
		const p = { tsz, warn: cfg.warn ?? 24, hit: false };
		const side = Math.floor(Math.random() * 4);
		if (side <= 1) {
			const size = tsz;
			let px = aim ? soul.x + randfRange(-70.0, 70.0) : randfRange(box.position.x, box.end.x);
			px = clamp(px, box.position.x + size.x * 0.5, box.end.x - size.x * 0.5);
			p.size = size;
			p.rot = 0.0;
			p.pos = new Vector2(px, box.position.y - size.y * 0.5);
			p.vel = new Vector2(0.0, spd);
		} else {
			const size = new Vector2(tsz.y, tsz.x);
			let py = aim ? soul.y + randfRange(-50.0, 50.0) : randfRange(box.position.y, box.end.y);
			py = clamp(py, box.position.y + size.y * 0.5, box.end.y - size.y * 0.5);
			p.size = size;
			if (side === 2) {
				p.rot = -PI * 0.5;
				p.pos = new Vector2(box.position.x - size.x * 0.5, py);
				p.vel = new Vector2(spd, 0.0);
			} else {
				p.rot = PI * 0.5;
				p.pos = new Vector2(box.end.x + size.x * 0.5, py);
				p.vel = new Vector2(-spd, 0.0);
			}
		}
		u.projs.push(p);
	}

	_proj_hit_rect(p) {
		const sx = p.size.x * 0.88;
		const sy = p.size.y * 0.88;
		return new Rect2(p.pos.x - sx * 0.5, p.pos.y - sy * 0.5, sx, sy);
	}

	_undertale_bot_input(u) {
		const box = u.box;
		const soul = u.soul;
		const dirs = [
			new Vector2(0, 0), new Vector2(-1, 0), new Vector2(1, 0), new Vector2(0, -1), new Vector2(0, 1),
			new Vector2(-1, -1).normalized(), new Vector2(1, -1).normalized(),
			new Vector2(-1, 1).normalized(), new Vector2(1, 1).normalized(),
		];

		if (this.cpu_difficulty === 0 && Math.random() < 0.35) return this._blank_input();

		const steps_lookahead = this.cpu_difficulty === 0 ? 14 : (this.cpu_difficulty === 1 ? 24 : 36);
		let best = new Vector2(0, 0);
		let best_cost = Infinity;

		for (const d of dirs) {
			let cost = 0.0;
			for (let k = 1; k < steps_lookahead; k += 2) {
				const sp = this._clamp_soul(soul.add(d.mul(UT_SOUL_SPEED * k)), box);
				const sr = new Rect2(sp.x - 12, sp.y - 12, 24, 24);
				for (const p of u.projs) {
					if (p.hit) continue;
					const m = k - p.warn;
					const pp = p.pos.add(p.vel.mul(Math.max(m, 0)));
					if (sr.intersects(new Rect2(pp.x - p.size.x * 0.5, pp.y - p.size.y * 0.5, p.size.x, p.size.y))) {
						cost += 50.0;
					}
					if (this.cpu_difficulty === 2 && p.warn > 0) {
						const lane = Math.abs(p.vel.x) < 0.01
							? new Rect2(p.pos.x - p.size.x * 0.5, box.position.y, p.size.x, box.size.y)
							: new Rect2(box.position.x, p.pos.y - p.size.y * 0.5, box.size.x, p.size.y);
						if (sr.intersects(lane)) cost += 15.0;
					}
				}
			}
			const end_sp = this._clamp_soul(soul.add(d.mul(UT_SOUL_SPEED * 20.0)), box);
			cost += end_sp.distanceTo(box.getCenter()) * 0.003 + (d.x !== 0 || d.y !== 0 ? 0.04 : 0.0);
			if (cost < best_cost) {
				best_cost = cost;
				best = d;
			}
		}

		const i = this._blank_input();
		i.left = best.x < -0.1;
		i.right = best.x > 0.1;
		i.up = best.y < -0.1;
		i.down = best.y > 0.1;
		return i;
	}

	_update_undertale() {
		const u = this.undertale;
		const cfg = u.cfg;
		const owner = u.owner;
		const victim = u.victim;
		const box = u.box;
		u.t += 1;
		const t = u.t;
		const cast = cfg.cast | 0;
		const duration = cfg.duration | 0;

		if (t === cast) this._play_sfx(this._fx_names(owner, "ultimate_go"));
		if (u.flash > 0) u.flash -= 1;

		const pt = t - cast;
		if (pt > 20) {
			let inp;
			if (this.vs_bot && victim === this.p2) inp = this._undertale_bot_input(u);
			else if (NetworkManager.is_online && victim === this.p2) {
				if (this._client_input_queue.length > 0) this.p2.inp = this._client_input_queue.shift();
				inp = this.p2.inp;
			} else if (NetworkManager.is_online && this.page !== Page.FIGHT) inp = this._blank_input();
			else if (victim === this.p1) inp = this._read_player_inputs(1, this.p1_keys, this.p1_pad);
			else inp = this._read_player_inputs(2, this.p2_keys, this.p2_pad);

			let dir = new Vector2((inp.right ? 1 : 0) - (inp.left ? 1 : 0), (inp.down ? 1 : 0) - (inp.up ? 1 : 0));
			if (dir.x !== 0 || dir.y !== 0) dir = dir.normalized();
			u.soul = this._clamp_soul(u.soul.add(dir.mul(UT_SOUL_SPEED)), box);

			if (pt < duration - 100) {
				u.spawn_cd -= 1;
				if (u.spawn_cd <= 0) {
					u.spawn_cd = cfg.spawn_every ?? 26;
					this._spawn_undertale_proj(u);
				}
			}

			const soul = u.soul;
			const srect = new Rect2(soul.x - 6, soul.y - 6, 12, 12);
			const projs = u.projs;
			for (let i = projs.length - 1; i >= 0; i--) {
				const p = projs[i];
				if (p.warn > 0) {
					p.warn -= 1;
					continue;
				}
				p.pos = p.pos.add(p.vel);
				if (!p.hit && srect.intersects(this._proj_hit_rect(p))) {
					p.hit = true;
					victim.damage_percent += Number(cfg.hit_damage ?? 10.0);
					u.flash = 20;
					this._play_sfx([...this._fx_names(victim, "hurt"), ...this._fx_names(victim, "hit")]);
				}
				const pos = p.pos, sz = p.size, v = p.vel;
				if ((v.y > 0.0 && pos.y - sz.y * 0.5 > box.end.y) ||
					(v.x > 0.0 && pos.x - sz.x * 0.5 > box.end.x) ||
					(v.x < 0.0 && pos.x + sz.x * 0.5 < box.position.x)) {
					projs.splice(i, 1);
				}
			}
		}

		if (pt >= duration) this._end_undertale();
	}

	_end_undertale() {
		const owner = this.undertale.owner;
		const victim = this.undertale.victim;
		if (owner.state === Fighter.St.ULTIMATE) {
			owner.state = Fighter.St.IDLE;
			owner.frame = 0;
		}
		victim.invulnerable_timer = Math.max(victim.invulnerable_timer, 45);
		victim.state = victim.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
		victim.frame = 0;
		this.undertale = {};
	}

	_spawn_carnaval_parade(u) {
		const specs = [
			{ style: 0, w: 126.0, h: 74.0, minS: 8.6, maxS: 10.6 }, // Carroza Samba
			{ style: 1, w: 94.0, h: 64.0, minS: 9.8, maxS: 12.2 },  // Tambor Gigante
			{ style: 2, w: 136.0, h: 80.0, minS: 8.4, maxS: 10.2 }, // Tucán / Dragón Tropical
			{ style: 3, w: 108.0, h: 70.0, minS: 9.2, maxS: 11.4 }, // Comparsa Plumas
		];
		const sp = specs[Math.floor(Math.random() * specs.length)];
		const speed = randfRange(sp.minS, sp.maxS);
		u.parades.push({
			id: u.spawned,
			style: sp.style,
			w: sp.w,
			h: sp.h,
			x: W + sp.w * 0.5 + 24.0,
			speed,
			warn: 26,
			hit: false,
			phase: Math.random() * TAU,
		});
		u.spawned += 1;
	}

	_carnaval_bot_input(u) {
		const i = this._blank_input();
		const diff = this.cpu_difficulty;

		if (diff === 0 && Math.random() < 0.45) return i;

		// Keep the bot near a comfortable horizontal zone
		if (u.px > 340.0) i.left = true;
		else if (u.px < 170.0) i.right = true;

		let danger = null;
		let minT = Infinity;
		for (const p of u.parades) {
			if (p.hit) continue;
			const frontX = p.x - p.w * 0.5;
			const backX = p.x + p.w * 0.5;
			if (backX < u.px - 18.0) continue;
			const dist = Math.max(0.0, frontX - (u.px + 15.0));
			const framesToHit = p.warn + dist / Math.max(p.speed, 1.0);
			if (framesToHit < minT) {
				minT = framesToHit;
				danger = p;
			}
		}

		if (danger) {
			const reactWindow = diff === 2 ? 18.0 : (diff === 1 ? 14.0 : 10.0);
			if (minT <= reactWindow && (u.on_ground || (u.air_jumps > 0 && u.vy > 0.0 && u.py > 485.0 - danger.h))) {
				if (diff > 0 || Math.random() < 0.55) {
					i.jump = true;
				}
			}
		}
		return i;
	}

	_update_carnaval() {
		const u = this.carnaval;
		const cfg = u.cfg;
		const owner = u.owner;
		const victim = u.victim;
		u.t += 1;
		const t = u.t;
		const cast = cfg.cast | 0;
		const ground_y = 485.0;

		if (t === cast) this._play_sfx(this._fx_names(owner, "ultimate_go"));
		if (u.flash > 0) u.flash -= 1;
		if (u.invuln > 0) u.invuln -= 1;

		if (t <= cast) return;

		let inp;
		if (this.vs_bot && victim === this.p2) inp = this._carnaval_bot_input(u);
		else if (NetworkManager.is_online && victim === this.p2) {
			if (this._client_input_queue.length > 0) this.p2.inp = this._client_input_queue.shift();
			inp = this.p2.inp;
		} else if (NetworkManager.is_online && this.page !== Page.FIGHT) inp = this._blank_input();
		else if (victim === this.p1) inp = this._read_player_inputs(1, this.p1_keys, this.p1_pad);
		else inp = this._read_player_inputs(2, this.p2_keys, this.p2_pad);

		const jumpHeld = Boolean(inp.jump) || Boolean(inp.up);
		const freshJump = jumpHeld && !u.prev_jump;
		u.prev_jump = jumpHeld;

		if (freshJump) u.jump_buf = 6;
		else if (u.jump_buf > 0) u.jump_buf -= 1;

		const move = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
		u.vx = move * 5.8;
		if (move !== 0) u.facing = move;
		u.px = clamp(u.px + u.vx, 70.0, W - 70.0);

		if (u.on_ground && u.jump_buf > 0) {
			u.vy = -15.5;
			u.on_ground = false;
			u.jump_buf = 0;
			this._play_sfx(this._fx_names(victim, "jump"));
		} else if (!u.on_ground && freshJump && u.air_jumps > 0) {
			u.vy = -13.5;
			u.air_jumps -= 1;
			u.jump_buf = 0;
			this._play_sfx(this._fx_names(victim, "jump"));
		}

		u.vy += 0.68;
		u.py += u.vy;
		if (u.py >= ground_y) {
			u.py = ground_y;
			u.vy = 0.0;
			u.on_ground = true;
			u.air_jumps = 1;
		}

		if (u.spawned < u.total_parades) {
			u.spawn_cd -= 1;
			if (u.spawn_cd <= 0) {
				this._spawn_carnaval_parade(u);
				u.spawn_cd = randiRange(58, 86);
			}
		}

		const k = victim.body_scale();
		const vrect = new Rect2(u.px - 15.0 * k, u.py - 68.0 * k, 30.0 * k, 68.0 * k);

		for (let i = u.parades.length - 1; i >= 0; i--) {
			const p = u.parades[i];
			if (p.warn > 0) {
				p.warn -= 1;
				continue;
			}
			p.x -= p.speed;

			const pw = p.w * 0.84;
			const ph = p.h * 0.84;
			const prect = new Rect2(p.x - pw * 0.5, ground_y - ph, pw, ph);
			if (!p.hit && u.invuln <= 0 && vrect.intersects(prect)) {
				p.hit = true;
				victim.damage_percent += Number(cfg.hit_damage ?? 60.0);
				u.flash = 24;
				u.invuln = 30;
				u.vy = Math.min(u.vy, -7.5);
				u.on_ground = false;
				this._play_sfx([...this._fx_names(victim, "hurt"), ...this._fx_names(victim, "hit_heavy"), "yoseryago_boom"]);
			}

			if (p.x + p.w * 0.5 < -40.0) {
				u.parades.splice(i, 1);
				u.passed += 1;
			}
		}

		if (u.spawned >= u.total_parades && u.parades.length === 0) {
			u.outro += 1;
			if (u.outro >= 24) this._end_carnaval();
		}
	}

	_end_carnaval() {
		const owner = this.carnaval.owner;
		const victim = this.carnaval.victim;
		if (owner && owner.state === Fighter.St.ULTIMATE) {
			owner.state = owner.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			owner.frame = 0;
		}
		if (victim) {
			victim.invulnerable_timer = Math.max(victim.invulnerable_timer, 45);
			victim.state = victim.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			victim.frame = 0;
		}
		this.carnaval = {};
		if (this.yose_keyboard) this.yose_keyboard.refreshLaunch();
	}

	_start_puju_duel_3d(owner, victim, cfg) {
		if (this.duel_3d != null) return;

		this._client_input_queue = [];
		this._remote_duel_input = null;
		this._remote_duel_input_at = 0;

		for (const f of [owner, victim]) {
			f.vx = 0.0;
			f.vy = 0.0;
			f.stun = 0;
			f.charging = false;
			f.kick_charge_time = 0.0;
			f.kick_charge_damage_mult = 1.0;
			if ([Fighter.St.HIT, Fighter.St.GRABBED, Fighter.St.THROW, Fighter.St.GRAB, Fighter.St.HOLD].includes(f.state)) {
				f.state = f.on_ground ? Fighter.St.IDLE : Fighter.St.JUMP;
			}
		}

		this.duel = { owner, victim, cfg, t: 0, duel_3d: true };
		this.duel_3d = new Duel3D(this.glCanvas, this.stageEl);

		// The duel always keeps P1 on the left slot and P2/CPU on the right slot.
		// Using the ultimate's owner/victim order here made the local player control
		// the opponent's character whenever the CPU (P2) cast PUJU's ultimate.
		const d1 = this.p1;
		const d2 = this.p2;
		const d1_name = Fighter.display_name(d1.char_name);
		const d2_name = Fighter.display_name(d2.char_name);
		const d2_tag = d2.label || (this.vs_bot ? "CPU" : "P2");
		const labels = [`${d1.label || "P1"} - ${d1_name}`, `${d2_tag} - ${d2_name}`];
		const colors = [d1.color, d2.color];
		const textures = [this._get_duel_sprite(d1.char_name), this._get_duel_sprite(d2.char_name)];
		// Online: the host simulates both slots (the remote input comes from the
		// joining player) and replicates the state. Offline vs CPU keeps the bot.
		const bots = [false, this.vs_bot];
		const online = NetworkManager.is_online;

		this.duel_3d.finished.connect((w) => this._on_puju_duel_finished(w));
		this.duel_3d.shot_fired.connect(() => this._play_sfx(["punch"]));
		this.duel_3d.player_hit.connect(() => this._play_sfx(["hit_heavy", "hit_punch"]));

		const duration_sec = Number(cfg.duration ?? 600) / 60.0;
		const connected_pads = getConnectedGamepads();
		const p1_has_pad = connected_pads.length >= 1;
		const mouse_idx = (isTouchDevice() || !p1_has_pad) ? 0 : -1;

		this.duel_3d.setup(
			labels, colors, textures, bots, this.cpu_difficulty,
			duration_sec, mouse_idx, (slot) => this._duel3d_input_provider(slot), new Vector2(W, H),
			{ online, viewSlot: 0, viewOnly: false }
		);
	}

	// Online client: renders the host's duel and sends its input back.
	_start_remote_puju_duel_3d() {
		if (this.duel_3d != null) return;
		const d1 = this.p1;
		const d2 = this.p2;
		if (!d1 || !d2) return;

		const d1_name = Fighter.display_name(d1.char_name);
		const d2_name = Fighter.display_name(d2.char_name);
		const d2_tag = d2.label || "P2";
		const labels = [`${d1.label || "P1"} - ${d1_name}`, `${d2_tag} - ${d2_name}`];
		const colors = [d1.color, d2.color];
		const textures = [this._get_duel_sprite(d1.char_name), this._get_duel_sprite(d2.char_name)];

		this.duel = { remote: true };
		this.duel_3d = new Duel3D(this.glCanvas, this.stageEl);
		this.duel_3d.shot_fired.connect(() => this._play_sfx(["punch"]));
		this.duel_3d.player_hit.connect(() => this._play_sfx(["hit_heavy", "hit_punch"]));

		const cfg = Fighter.ultimate_for("PUJU");
		const duration_sec = Number(cfg.duration ?? 600) / 60.0;
		this.duel_3d.setup(
			labels, colors, textures, [false, false], this.cpu_difficulty,
			duration_sec, 1, () => this._duel3d_remote_provider(), new Vector2(W, H),
			{ online: true, viewSlot: 1, viewOnly: true }
		);
	}

	// Online client input reader: the joining player uses their P1 bindings,
	// exactly like during the normal fight.
	_duel3d_remote_provider() {
		const inp = this._read_player_inputs(1, this.p1_keys, this.p1_pad);
		const connected = getConnectedGamepads();
		if (connected.length >= 1) {
			const pad = connected[0];
			const PAD_LOOK_DEADZONE = 0.15;
			const rx = getJoyAxis(pad, JOY_AXIS_RIGHT_X);
			const ry = getJoyAxis(pad, JOY_AXIS_RIGHT_Y);
			inp.look_x = Math.abs(rx) > PAD_LOOK_DEADZONE ? rx : 0.0;
			inp.look_y = Math.abs(ry) > PAD_LOOK_DEADZONE ? ry : 0.0;
			inp.has_pad = true;
		} else {
			inp.look_x = 0.0;
			inp.look_y = 0.0;
			inp.has_pad = false;
		}
		return inp;
	}

	_send_duel_input() {
		if (!NetworkManager.is_online || NetworkManager.is_host || !this.duel_3d) return;
		const inp = this.duel_3d.sample_input(this.duel_3d.view_slot, 1.0 / 60.0);
		if (inp) NetworkManager.send_message({ type: "duel_input", inp });
	}

	_get_duel_sprite(char_name) {
		const cn = char_name.toLowerCase();
		// Prefer the tight portrait crop when available (e.g. Hollow Knight's wide
		// shared sprite canvas would otherwise look tiny inside the 3D duel).
		for (const path of [`res://sprites/${cn}/${cn}_portrait.png`, `res://sprites/${cn}/${cn}_idle.png`]) {
			const tex = this._get_sprite(path);
			if (tex) {
				if (cn === "madeline" && typeof document !== "undefined") {
					return this.renderer._composeMadelinePortraitCanvas(tex);
				}
				return tex;
			}
		}
		return null;
	}

	_duel3d_input_provider(slot) {
		// Online host: the second slot is controlled by the joining player.
		if (NetworkManager.is_online && NetworkManager.is_host && slot === 1) {
			const remote = this._remote_duel_input;
			const age = (performance.now() - this._remote_duel_input_at) / 1000.0;
			if (!remote) return { remote: true };
			// If the client goes silent, keep its aim but stop movement / shooting.
			if (age > 0.75) return { remote: true, yaw: remote.yaw, pitch: remote.pitch };
			return { ...remote, remote: true };
		}

		const player_id = slot + 1;
		const keys_map = player_id === 1 ? this.p1_keys : this.p2_keys;
		const pad_map = player_id === 1 ? this.p1_pad : this.p2_pad;
		const inp = this._read_player_inputs(player_id, keys_map, pad_map);

		const connected = getConnectedGamepads();
		if (connected.length >= player_id) {
			const pad = connected[player_id - 1];
			const PAD_LOOK_DEADZONE = 0.15;
			const rx = getJoyAxis(pad, JOY_AXIS_RIGHT_X);
			const ry = getJoyAxis(pad, JOY_AXIS_RIGHT_Y);
			inp.look_x = Math.abs(rx) > PAD_LOOK_DEADZONE ? rx : 0.0;
			inp.look_y = Math.abs(ry) > PAD_LOOK_DEADZONE ? ry : 0.0;
			inp.has_pad = true;
		} else {
			inp.look_x = 0.0;
			inp.look_y = 0.0;
			inp.has_pad = false;
		}
		return inp;
	}

	_on_puju_duel_finished(winner_slot) {
		if (!this.duel || Object.keys(this.duel).length === 0) return;

		// The duel slots are always [P1, P2] regardless of who cast the ultimate,
		// so the winner index must map to the same order.
		const fighters_arr = [this.p1, this.p2];

		if (winner_slot >= 0 && winner_slot <= 1) {
			const loser = fighters_arr[1 - winner_slot];
			// Duel loser is instantly KO'd: lose one stock and respawn (or end the
			// round if it was their last stock). Massive damage for good measure.
			loser.damage_percent = Math.max(loser.damage_percent, 1000.0);
			this._trigger_ko_blast(loser);
		} else {
			// Draw: both fighters take heavy damage instead of a stock.
			for (const f of fighters_arr) f.damage_percent = Math.max(f.damage_percent, 500.0);
			this.hitstop = 8;
		}

		for (const f of fighters_arr) {
			f.invulnerable_timer = Math.max(f.invulnerable_timer, 60);
			if (f.state === Fighter.St.ULTIMATE) {
				f.state = Fighter.St.IDLE;
				f.frame = 0;
			}
		}

		this.duel = {};
		if (this.duel_3d) {
			this.duel_3d.destroy();
			this.duel_3d = null;
		}
	}
}

window.addEventListener("DOMContentLoaded", () => {
	const app = new SuperCangrejosApp();
	app.init();
	window.__SCB_APP__ = app;
});

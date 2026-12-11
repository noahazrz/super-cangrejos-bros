import { Color, Rect2, Vector2, clamp, lerp } from "./core.js";

export class Fighter {
	static St = Object.freeze({
		IDLE: 0,
		WALK: 1,
		JUMP: 2,
		CROUCH: 3,
		PUNCH: 4,
		KICK: 5,
		SPECIAL: 6,
		HIT: 7,
		KNOCKDOWN: 8,
		KO: 9,
		ULTIMATE: 10,
		GRAB: 11,
		HOLD: 12,
		GRABBED: 13,
		THROW: 14,
	});

	static WORLD_W = 1536.0;
	static WORLD_H = 864.0;
	static STAGE_L = -120.0;
	static STAGE_R = 1656.0;
	static BLAST_TOP = -260.0;
	static BLAST_BOTTOM = 920.0;
	static GRAVITY_UP = 0.65;
	static GRAVITY_FALL = 0.5;
	static GRAVITY = 0.65;
	static BODY_W = 40.0;
	static DARIA_MOTO_CD = 300; // 5 s a 60 fps entre motos lanzadas
	// YOSERYAGO mide 2/3 de su tamaño original (un 33,33 % más pequeño).
	static YOSE_SCALE = 2.0 / 3.0;
	static PLAT_EDGE = 8.0;
	static DROP_FRAMES = 10;
	static MAX_STOCKS = 3;
	static COOLDOWN_MS = 2000;

	static KD_FALL_FRAMES = 8;
	static KD_LIE_FRAMES = 35;
	static KD_RISE_FRAMES = 8;

	static GRAB_DIST = 34.0;
	static THROW_FRAMES = 16;

	static COMMAND_BUFFER_MAX = 24;

	// FRAGA: patada aérea propulsada (air_dash) y patada en picado (air_dive)
	static FRAGA_AIR_DASH_SPEED = 13.0;
	static FRAGA_DIVE_SPEED = 17.0;
	static FRAGA_DIVE_MIN_DMG = 5.0;   // caída muy corta
	static FRAGA_DIVE_MAX_DMG = 140.0; // caída desde muy alto (x3,5)
	static FRAGA_DIVE_MAX_FALL = 450.0; // px de caída para el daño máximo
	static FRAGA_DIVE_DMG_EXP = 3.0;    // curva: cerca sigue haciendo poco, de lejos se dispara
	static HCF_KICK_WINDOW = 7;

	static mv(over) {
		return {
			startup: 5, active: 3, recovery: 9,
			dmg: 6, stun: 12,
			reach: 60.0, hy: -90.0, hh: 26.0, push: 6.0,
			knockdown: false,
			...over,
		};
	}

	static base_moveset() {
		const mv = Fighter.mv;
		return {
			punch: {
				stand: mv({ startup: 4, active: 3, recovery: 8, dmg: 5, stun: 12, reach: 62.0, hy: -90.0, hh: 26.0, push: 5.5 }),
				side: mv({ startup: 4, active: 3, recovery: 8, dmg: 5, stun: 12, reach: 62.0, hy: -90.0, hh: 26.0, push: 5.5 }),
				up: mv({ startup: 5, active: 4, recovery: 10, dmg: 9, stun: 15, reach: 50.0, hy: -130.0, hh: 55.0, push: 8.5 }),
				crouch: mv({ startup: 4, active: 3, recovery: 7, dmg: 6, stun: 11, reach: 52.0, hy: -34.0, hh: 24.0, push: 4.5 }),
				down: mv({ startup: 4, active: 3, recovery: 7, dmg: 6, stun: 11, reach: 52.0, hy: -34.0, hh: 24.0, push: 4.5 }),
				air: mv({ startup: 4, active: 7, recovery: 9, dmg: 7, stun: 14, reach: 56.0, hy: -75.0, hh: 65.0, push: 6.5 }),
				air_side: mv({ startup: 4, active: 7, recovery: 9, dmg: 7, stun: 14, reach: 56.0, hy: -75.0, hh: 65.0, push: 6.5 }),
				air_up: mv({ startup: 4, active: 5, recovery: 9, dmg: 8, stun: 14, reach: 48.0, hy: -125.0, hh: 60.0, push: 8.0 }),
				air_down: mv({ startup: 5, active: 6, recovery: 11, dmg: 8, stun: 15, reach: 50.0, hy: -18.0, hh: 50.0, push: 7.0 }),
			},
			kick: {
				stand: mv({ startup: 7, active: 4, recovery: 13, dmg: 11, stun: 18, reach: 82.0, hy: -62.0, hh: 28.0, push: 9.5 }),
				side: mv({ startup: 7, active: 4, recovery: 13, dmg: 11, stun: 18, reach: 82.0, hy: -62.0, hh: 28.0, push: 9.5 }),
				up: mv({ startup: 6, active: 5, recovery: 14, dmg: 13, stun: 20, reach: 66.0, hy: -135.0, hh: 65.0, push: 11.0 }),
				crouch: mv({ startup: 8, active: 4, recovery: 15, dmg: 10, stun: 18, reach: 92.0, hy: -22.0, hh: 22.0, push: 9.0, knockdown: true }),
				down: mv({ startup: 8, active: 4, recovery: 15, dmg: 10, stun: 18, reach: 92.0, hy: -22.0, hh: 22.0, push: 9.0, knockdown: true }),
				air: mv({ startup: 5, active: 9, recovery: 11, dmg: 10, stun: 18, reach: 78.0, hy: -55.0, hh: 65.0, push: 8.5 }),
				air_side: mv({ startup: 5, active: 9, recovery: 11, dmg: 10, stun: 18, reach: 78.0, hy: -55.0, hh: 65.0, push: 8.5 }),
				air_up: mv({ startup: 5, active: 6, recovery: 12, dmg: 12, stun: 20, reach: 60.0, hy: -130.0, hh: 70.0, push: 10.5, air_vy: -11.5 }),
				air_down: mv({ startup: 5, active: 8, recovery: 12, dmg: 12, stun: 20, reach: 58.0, hy: -15.0, hh: 60.0, push: 8.5, air_vy: 6.5 }),
			},
		};
	}

	static tweak(m, kind, stance_name, changes) {
		if (m[kind] && m[kind][stance_name]) {
			Object.assign(m[kind][stance_name], changes);
		}
	}

	static set_hitbox(m, kind, stance_name, reach, hy, hh) {
		Fighter.tweak(m, kind, stance_name, { reach, hy, hh });
	}

	static PRIETO_GRAB = {
		reach: 95.0, h: 125.0, startup: 6, active: 5, recovery: 26,
		throw_mult: 1.2, hold: 110,
		lunge: 7.0, armor: true, air_grab: true,
		pummel_dmg: 4.0, pummel_cd: 18,
		throws: {
			fwd: { dmg: 10.0, push: 10.0, vy: -5.0 },
			back: { dmg: 11.0, push: 11.0, vy: -5.5 },
			up: { dmg: 9.0, push: 1.5, vy: -13.0 },
			down: { dmg: 12.0, push: 3.0, vy: -4.0, knockdown: true },
		},
	};

	static GRAB_STATS = {
		FRAGA: { reach: 70.0, startup: 6, throw_mult: 1.15, hold: 80 },
		ALBA: { reach: 54.0, startup: 4, throw_mult: 0.9, hold: 60 },
		DARIA: { reach: 60.0, startup: 5, throw_mult: 1.0, hold: 70 },
		PRIETO: Fighter.PRIETO_GRAB,
		YELLOW: Fighter.PRIETO_GRAB,
		PURPLE: { reach: 58.0, startup: 5, throw_mult: 1.0, hold: 70 },
		ORANGE: { reach: 52.0, startup: 4, throw_mult: 0.9, hold: 60 },
		CYAN: { reach: 62.0, startup: 5, throw_mult: 1.0, hold: 70 },
		DEDIN: { reach: 66.0, startup: 5, throw_mult: 1.0, hold: 70 },
		PUJU: { reach: 60.0, startup: 5, throw_mult: 1.0, hold: 65 },
		MADELINE: { reach: 56.0, startup: 5, throw_mult: 1.0, hold: 65 },
		HOLLOWKNIGHT: { reach: 60.0, startup: 5, throw_mult: 1.0, hold: 68 },
		YOSERYAGO: { reach: 70.0 * Fighter.YOSE_SCALE, h: 85.0 * Fighter.YOSE_SCALE, startup: 5, throw_mult: 1.05, hold: 68 },
	};

	static grab_stats_for(c_name) {
		const g = {
			reach: 58.0, h: 85.0, startup: 5, active: 3, recovery: 22,
			throw_mult: 1.0, hold: 70,
			lunge: 0.0, armor: false, air_grab: false,
			pummel_dmg: 2.0, pummel_cd: 14, throws: {},
		};
		const key = String(c_name || "").toUpperCase();
		if (Fighter.GRAB_STATS[key]) {
			Object.assign(g, Fighter.GRAB_STATS[key]);
		}
		return g;
	}

	static CHAR_STATS = {
		FRAGA: { walk_speed: 4.0, jump_v: -13.2, double_jump_v: -12.5, weight: 1.15, ult_damage_needed: 90.0, ult_gain_mult: 1.1 },
		ALBA: { walk_speed: 4.6, jump_v: -15.0, double_jump_v: -14.2, weight: 0.92, ult_damage_needed: 100.0, ult_gain_mult: 1.0 },
		DARIA: { walk_speed: 4.0, jump_v: -14.5, double_jump_v: -13.5, weight: 1.0, ult_damage_needed: 95.0, ult_gain_mult: 1.05 },
		PRIETO: { walk_speed: 2.8, jump_v: -12.5, double_jump_v: -11.0, weight: 2.0, ult_damage_needed: 130.0, ult_gain_mult: 0.85 },
		YELLOW: { walk_speed: 2.8, jump_v: -12.5, double_jump_v: -11.0, weight: 2.0, ult_damage_needed: 130.0, ult_gain_mult: 0.85 },
		PURPLE: { walk_speed: 3.8, jump_v: -14.2, double_jump_v: -13.0, weight: 1.05, ult_damage_needed: 100.0, ult_gain_mult: 1.0 },
		ORANGE: { walk_speed: 4.8, jump_v: -15.2, double_jump_v: -14.5, weight: 0.88, ult_damage_needed: 85.0, ult_gain_mult: 1.15 },
		CYAN: { walk_speed: 4.3, jump_v: -14.6, double_jump_v: -13.6, weight: 0.96, ult_damage_needed: 100.0, ult_gain_mult: 1.0 },
		DEDIN: { walk_speed: 5.2, jump_v: -15.5, double_jump_v: -14.6, weight: 0.78, ult_damage_needed: 105.0, ult_gain_mult: 1.15 },
		PUJU: { walk_speed: 5.0, jump_v: -15.0, double_jump_v: -13.8, weight: 0.9, ult_damage_needed: 80.0, ult_gain_mult: 1.2 },
		MADELINE: { walk_speed: 4.9, jump_v: -14.8, double_jump_v: -13.8, max_jumps: 2, weight: 0.86, ult_damage_needed: 95.0, ult_gain_mult: 1.1 },
		HOLLOWKNIGHT: { walk_speed: 4.6, jump_v: -15.0, double_jump_v: -13.9, max_jumps: 2, weight: 0.9, ult_damage_needed: 90.0, ult_gain_mult: 1.1 },
		YOSERYAGO: { walk_speed: 4.4, jump_v: -14.8, double_jump_v: -13.8, weight: 1.0, ult_damage_needed: 95.0, ult_gain_mult: 1.05 },
	};

	static base_stats() {
		return {
			walk_speed: 4.2,
			jump_v: -14.5,
			double_jump_v: -13.0,
			max_jumps: 3,
			extra_jumps: 2,
			weight: 1.0,
			ult_damage_needed: 100.0,
			ult_gain_mult: 1.0,
		};
	}

	static stats_for(c_name) {
		const s = Fighter.base_stats();
		const key = String(c_name || "").toUpperCase();
		if (Fighter.CHAR_STATS[key]) {
			Object.assign(s, Fighter.CHAR_STATS[key]);
		}
		return s;
	}

	static display_name(c_name) {
		return String(c_name || "").toUpperCase() === "HOLLOWKNIGHT" ? "HOLLOW KNIGHT" : String(c_name || "");
	}

	static moveset_for(c_name) {
		const m = Fighter.base_moveset();
		const key = String(c_name || "").toUpperCase();
		if (key === "FRAGA") {
			Fighter.set_hitbox(m, "kick", "stand", 105.0, -67.0, 38.0);
			Fighter.set_hitbox(m, "kick", "side", 105.0, -67.0, 38.0);
			Fighter.set_hitbox(m, "kick", "up", 85.0, -145.0, 75.0);
			Fighter.set_hitbox(m, "kick", "crouch", 115.0, -26.0, 30.0);
			Fighter.set_hitbox(m, "kick", "down", 115.0, -26.0, 30.0);
			Fighter.set_hitbox(m, "kick", "air", 98.0, -58.0, 85.0);
			Fighter.set_hitbox(m, "kick", "air_side", 98.0, -58.0, 85.0);
			Fighter.set_hitbox(m, "kick", "air_up", 78.0, -140.0, 80.0);
			Fighter.set_hitbox(m, "kick", "air_down", 75.0, -20.0, 75.0);
			m.kick.air_dash = Fighter.mv({ startup: 2, active: 10, recovery: 5, dmg: 9, stun: 16, reach: 92.0, hy: -90.0, hh: 70.0, push: 10.0, air_vy: 0.0 });
			m.kick.air_dive = Fighter.mv({ startup: 1, active: 400, recovery: 8, dmg: 5, stun: 18, reach: 64.0, hy: -45.0, hh: 95.0, push: 5.0, air_vy: 10.0 });
		} else if (key === "PRIETO" || key === "YELLOW") {
			Fighter.set_hitbox(m, "kick", "stand", 82.0, -70.0, 38.0);
			Fighter.set_hitbox(m, "kick", "side", 82.0, -70.0, 38.0);
			Fighter.set_hitbox(m, "kick", "up", 72.0, -135.0, 65.0);
			Fighter.set_hitbox(m, "kick", "crouch", 80.0, -26.0, 28.0);
			Fighter.set_hitbox(m, "kick", "down", 80.0, -26.0, 28.0);
			Fighter.set_hitbox(m, "kick", "air", 82.0, -60.0, 65.0);
			Fighter.set_hitbox(m, "kick", "air_side", 82.0, -60.0, 65.0);
			Fighter.set_hitbox(m, "kick", "air_up", 70.0, -130.0, 68.0);
			Fighter.set_hitbox(m, "kick", "air_down", 70.0, -20.0, 60.0);
			Fighter.tweak(m, "punch", "stand", { dmg: 12, push: 10.0, reach: 74.0 });
			Fighter.tweak(m, "punch", "side", { dmg: 12, push: 10.0, reach: 74.0 });
			Fighter.tweak(m, "punch", "up", { dmg: 16, push: 13.0, reach: 66.0 });
			Fighter.tweak(m, "punch", "crouch", { dmg: 10, push: 9.0, reach: 66.0 });
			Fighter.tweak(m, "punch", "down", { dmg: 10, push: 9.0, reach: 66.0 });
			Fighter.tweak(m, "punch", "air", { dmg: 13, push: 10.0 });
			Fighter.tweak(m, "punch", "air_side", { dmg: 13, push: 10.0 });
			Fighter.tweak(m, "punch", "air_up", { dmg: 15, push: 12.5 });
			Fighter.tweak(m, "punch", "air_down", { dmg: 14, push: 11.0 });
		} else if (key === "DEDIN") {
			Fighter.tweak(m, "punch", "stand", { startup: 3, active: 3, recovery: 5, reach: 68.0, dmg: 4, push: 4.5 });
			Fighter.tweak(m, "punch", "side", { startup: 3, active: 3, recovery: 5, reach: 68.0, dmg: 4, push: 4.5 });
			Fighter.tweak(m, "punch", "up", { startup: 3, active: 3, recovery: 6, reach: 45.0, hy: -140.0, hh: 70.0, dmg: 6, push: 6.0 });
			Fighter.tweak(m, "punch", "crouch", { startup: 3, active: 3, recovery: 5, reach: 55.0, dmg: 5, push: 4.0 });
			Fighter.tweak(m, "punch", "down", { startup: 3, active: 3, recovery: 5, reach: 55.0, dmg: 5, push: 4.0 });
			Fighter.tweak(m, "punch", "air", { startup: 3, active: 5, recovery: 6, reach: 60.0, dmg: 6, push: 5.5 });
			Fighter.tweak(m, "punch", "air_side", { startup: 3, active: 5, recovery: 6, reach: 60.0, dmg: 6, push: 5.5 });
			Fighter.tweak(m, "punch", "air_up", { startup: 3, active: 4, recovery: 6, reach: 45.0, hy: -140.0, hh: 75.0, dmg: 7, push: 6.5 });
			Fighter.tweak(m, "punch", "air_down", { startup: 3, active: 5, recovery: 7, reach: 45.0, hy: -15.0, hh: 65.0, dmg: 6, push: 5.5 });

			Fighter.set_hitbox(m, "kick", "stand", 145.0, -75.0, 26.0);
			Fighter.set_hitbox(m, "kick", "side", 145.0, -75.0, 26.0);
			Fighter.set_hitbox(m, "kick", "up", 42.0, -230.0, 160.0);
			Fighter.set_hitbox(m, "kick", "crouch", 155.0, -24.0, 22.0);
			Fighter.set_hitbox(m, "kick", "down", 155.0, -24.0, 22.0);
			Fighter.set_hitbox(m, "kick", "air", 140.0, -65.0, 28.0);
			Fighter.set_hitbox(m, "kick", "air_side", 140.0, -65.0, 28.0);
			Fighter.set_hitbox(m, "kick", "air_up", 42.0, -235.0, 165.0);
			Fighter.set_hitbox(m, "kick", "air_down", 42.0, -5.0, 140.0);

			Fighter.tweak(m, "kick", "stand", { startup: 4, active: 4, recovery: 7, dmg: 11, push: 10.0 });
			Fighter.tweak(m, "kick", "side", { startup: 4, active: 4, recovery: 7, dmg: 11, push: 10.0 });
			Fighter.tweak(m, "kick", "up", { startup: 4, active: 4, recovery: 8, dmg: 13, push: 12.0 });
			Fighter.tweak(m, "kick", "crouch", { startup: 4, active: 4, recovery: 8, dmg: 10, push: 9.0, knockdown: true });
			Fighter.tweak(m, "kick", "down", { startup: 4, active: 4, recovery: 8, dmg: 10, push: 9.0, knockdown: true });
			Fighter.tweak(m, "kick", "air", { startup: 4, active: 6, recovery: 8, dmg: 10, push: 9.0 });
			Fighter.tweak(m, "kick", "air_side", { startup: 4, active: 6, recovery: 8, dmg: 10, push: 9.0 });
			Fighter.tweak(m, "kick", "air_up", { startup: 4, active: 5, recovery: 8, dmg: 12, push: 11.5 });
			Fighter.tweak(m, "kick", "air_down", { startup: 4, active: 6, recovery: 8, dmg: 12, push: 10.0, air_vy: 8.0 });
		} else if (key === "MADELINE") {
			Fighter.tweak(m, "punch", "stand", { startup: 3, active: 3, recovery: 7, dmg: 6, reach: 54.0, hy: -44.0, hh: 24.0, push: 5.5 });
			Fighter.tweak(m, "punch", "side", { startup: 3, active: 3, recovery: 7, dmg: 6, reach: 54.0, hy: -44.0, hh: 24.0, push: 5.5 });
			Fighter.tweak(m, "punch", "up", { startup: 4, active: 4, recovery: 8, dmg: 9, reach: 48.0, hy: -72.0, hh: 44.0, push: 8.0 });
			Fighter.tweak(m, "punch", "crouch", { startup: 3, active: 3, recovery: 6, dmg: 6, reach: 48.0, hy: -26.0, hh: 20.0, push: 5.0 });
			Fighter.tweak(m, "punch", "down", { startup: 3, active: 3, recovery: 6, dmg: 6, reach: 48.0, hy: -26.0, hh: 20.0, push: 5.0 });
			Fighter.tweak(m, "punch", "air", { hy: -46.0, hh: 44.0 });
			Fighter.tweak(m, "punch", "air_side", { hy: -46.0, hh: 44.0 });
			Fighter.tweak(m, "punch", "air_up", { hy: -72.0, hh: 44.0 });
			Fighter.tweak(m, "punch", "air_down", { hy: -14.0, hh: 40.0 });

			const dashBase = { startup: 2, active: 11, recovery: 4, dmg: 10, stun: 16, reach: 56.0, hy: -54.0, hh: 52.0, push: 9.5 };
			Fighter.tweak(m, "kick", "stand", dashBase);
			Fighter.tweak(m, "kick", "side", dashBase);
			Fighter.tweak(m, "kick", "air", dashBase);
			Fighter.tweak(m, "kick", "air_side", dashBase);
			Fighter.tweak(m, "kick", "up", { ...dashBase, dmg: 11, stun: 18, reach: 48.0, hy: -68.0, hh: 62.0, push: 10.5 });
			Fighter.tweak(m, "kick", "air_up", { ...dashBase, dmg: 11, stun: 18, reach: 48.0, hy: -68.0, hh: 62.0, push: 10.5 });
			Fighter.tweak(m, "kick", "crouch", { ...dashBase, stun: 17, reach: 52.0, hy: -46.0, hh: 48.0, push: 9.0, knockdown: true });
			Fighter.tweak(m, "kick", "down", { ...dashBase, stun: 17, reach: 52.0, hy: -46.0, hh: 48.0, push: 9.0, knockdown: true });
			Fighter.tweak(m, "kick", "air_down", { ...dashBase, stun: 17, reach: 52.0, hy: -46.0, hh: 48.0, push: 9.0, knockdown: true });
		} else if (key === "HOLLOWKNIGHT") {
			// Nail slashes: long, thin reach with a downward pogo strike.
			const nail = { startup: 4, active: 4, recovery: 8, dmg: 7, stun: 14, reach: 84.0, hy: -96.0, hh: 44.0, push: 7.0 };
			Fighter.tweak(m, "punch", "stand", { ...nail });
			Fighter.tweak(m, "punch", "side", { ...nail });
			Fighter.tweak(m, "punch", "up", { startup: 4, active: 5, recovery: 9, dmg: 9, stun: 16, reach: 56.0, hy: -150.0, hh: 80.0, push: 9.0 });
			Fighter.tweak(m, "punch", "crouch", { startup: 4, active: 4, recovery: 7, dmg: 7, stun: 13, reach: 74.0, hy: -42.0, hh: 34.0, push: 6.0 });
			Fighter.tweak(m, "punch", "down", { startup: 4, active: 4, recovery: 7, dmg: 7, stun: 13, reach: 74.0, hy: -42.0, hh: 34.0, push: 6.0 });
			Fighter.tweak(m, "punch", "air", { hy: -56.0, hh: 64.0 });
			Fighter.tweak(m, "punch", "air_side", { hy: -56.0, hh: 64.0 });
			Fighter.tweak(m, "punch", "air_up", { hy: -150.0, hh: 80.0 });
			// Pogo: generous downward hitbox that spikes and bounces the Knight upward.
			Fighter.tweak(m, "punch", "air_down", { startup: 4, active: 8, recovery: 8, dmg: 9, stun: 16, reach: 62.0, hy: -12.0, hh: 72.0, push: 6.0, air_vy: 3.0 });
			Fighter.tweak(m, "kick", "air_down", { startup: 4, active: 8, recovery: 8, dmg: 12, stun: 19, reach: 58.0, hy: -8.0, hh: 78.0, push: 7.0, air_vy: 5.0 });

			const nailKick = { startup: 6, active: 5, recovery: 12, dmg: 11, stun: 18, reach: 96.0, hy: -70.0, hh: 40.0, push: 9.5 };
			Fighter.tweak(m, "kick", "stand", { ...nailKick });
			Fighter.tweak(m, "kick", "side", { ...nailKick });
			Fighter.tweak(m, "kick", "air", { ...nailKick, hy: -60.0, hh: 60.0 });
			Fighter.tweak(m, "kick", "air_side", { ...nailKick, hy: -60.0, hh: 60.0 });
			Fighter.tweak(m, "kick", "up", { startup: 6, active: 5, recovery: 12, dmg: 13, stun: 20, reach: 62.0, hy: -155.0, hh: 85.0, push: 11.0 });
			Fighter.tweak(m, "kick", "air_up", { startup: 6, active: 5, recovery: 12, dmg: 13, stun: 20, reach: 62.0, hy: -155.0, hh: 85.0, push: 11.0 });
			Fighter.tweak(m, "kick", "crouch", { startup: 7, active: 5, recovery: 14, dmg: 10, stun: 18, reach: 88.0, hy: -30.0, hh: 32.0, push: 9.0, knockdown: true });
			Fighter.tweak(m, "kick", "down", { startup: 7, active: 5, recovery: 14, dmg: 10, stun: 18, reach: 88.0, hy: -30.0, hh: 32.0, push: 9.0, knockdown: true });
		} else if (key === "YOSERYAGO") {
			// Futaba pelea con ondas de datos:
			// YOSER (kick) lanza líneas horizontales de sonido por todo el mapa.
			// YAGO (punch) tarda algo más y desata una estrella de 8 rayos (reina de ajedrez) por todo el mapa.
			const yago = { startup: 22, active: 9, recovery: 18, dmg: 17, stun: 23, reach: Fighter.WORLD_W, hy: -44.0, hh: 36.0, push: 14.5 };
			Fighter.tweak(m, "punch", "stand", { ...yago });
			Fighter.tweak(m, "punch", "side", { ...yago });
			Fighter.tweak(m, "punch", "up", { ...yago, hy: -62.0, dmg: 18 });
			Fighter.tweak(m, "punch", "crouch", { ...yago, hy: -24.0, dmg: 16 });
			Fighter.tweak(m, "punch", "down", { ...yago, hy: -24.0, dmg: 16 });
			Fighter.tweak(m, "punch", "air", { ...yago });
			Fighter.tweak(m, "punch", "air_side", { ...yago });
			Fighter.tweak(m, "punch", "air_up", { ...yago, hy: -62.0, dmg: 18 });
			Fighter.tweak(m, "punch", "air_down", { ...yago, hy: -24.0, dmg: 16 });

			const yoser = { startup: 6, active: 8, recovery: 14, dmg: 14, stun: 20, reach: Fighter.WORLD_W, hy: -44.0, hh: 36.0, push: 12.5 };
			Fighter.tweak(m, "kick", "stand", { ...yoser });
			Fighter.tweak(m, "kick", "side", { ...yoser });
			Fighter.tweak(m, "kick", "up", { ...yoser, hy: -62.0, dmg: 14 });
			Fighter.tweak(m, "kick", "crouch", { ...yoser, hy: -24.0, dmg: 13 });
			Fighter.tweak(m, "kick", "down", { ...yoser, hy: -24.0, dmg: 13 });
			Fighter.tweak(m, "kick", "air", { ...yoser });
			Fighter.tweak(m, "kick", "air_side", { ...yoser });
			Fighter.tweak(m, "kick", "air_up", { ...yoser, hy: -62.0, dmg: 14 });
			Fighter.tweak(m, "kick", "air_down", { ...yoser, hy: -24.0, dmg: 13 });

			// Tamaño reducido a 2/3: solo se alinea la altura vertical al cuerpo pequeño;
			// las líneas horizontales y la estrella reina cruzan todo el mapa.
			for (const kind of ["punch", "kick"]) {
				for (const mv of Object.values(m[kind])) {
					mv.hy *= Fighter.YOSE_SCALE;
				}
			}
		}
		return m;
	}

	static get_display_stats(c_name) {
		const s = Fighter.stats_for(c_name);
		const m = Fighter.moveset_for(c_name);

		const spd = Number(s.walk_speed ?? 4.2);
		const kick_reach = m.kick?.stand ? Number(m.kick.stand.reach ?? 80.0) : Number(m.punch.stand.reach ?? 74.0);
		const jump = Math.abs(Number(s.jump_v ?? -14.5));
		const weight_val = Number(s.weight ?? 1.0);
		const power_dmg = m.kick?.stand ? Number(m.kick.stand.dmg ?? 11) | 0 : Number(m.punch.stand.dmg ?? 12) | 0;

		let role = "LUCHADOR SMASH";
		let desc = "Luchador versátil con doble salto, botón de salto y combate por porcentaje.";
		switch (String(c_name || "").toUpperCase()) {
			case "FRAGA":
				role = "ORGULLO BRAWLER";
				desc = "Gran vida y peso 1.40 que retarda el lanzamiento. Patadas gigantes y Rayo Trans.";
				break;
			case "ALBA":
				role = "ÁGIL / AÉREO";
				desc = "Agachado compacto del 50%, enorme salto y estampida devastadora.";
				break;
			case "DARIA":
				role = "CONTROL ESPACIAL";
				desc = "Control de distancias y flotabilidad en el abismo.";
				break;
			case "PRIETO":
			case "YELLOW":
				role = "GRAPPLER / SÚPER TANQUE";
				desc = "Estilo Bowser: peso 2.0, súper armadura al cargar y al agarrar, y una Garra con embestida que atrapa incluso en el aire.";
				break;
			case "PURPLE":
				role = "TÁCTICO / REMATADOR";
				desc = "Ataques verticales con gran impulso hacia arriba.";
				break;
			case "ORANGE":
				role = "PRESIONADOR RÁPIDO";
				desc = "Movilidad extrema, carga rápida de ulti y ofensiva aérea.";
				break;
			case "CYAN":
				role = "ZONER ACUÁTICO";
				desc = "Especialista en bordes y derribos al vacío.";
				break;
			case "DEDIN":
				role = "VELOZ / LÍNEA RECTA";
				desc = "Muy ligero y frágil (peso 0.78), pero con velocidad extrema (5.2), ataques vertiginosos y gran alcance lineal arriba/abajo.";
				break;
			case "MADELINE":
				role = "ESCALADORA / CELESTE DASH";
				desc = "Dash direccional en 8 direcciones con PATADA (se recarga al tocar el suelo). ¡Pulsa SALTO al dashear para Wavedash!";
				break;
			case "HOLLOWKNIGHT":
				role = "CABALLERO / POGO AÉREO";
				desc = "Aguijón de largo alcance. Ataca hacia ABAJO en el aire para hacer POGO y rebotar sobre el rival. ¡Encadena pogos!";
				break;
			case "YOSERYAGO":
				role = "HACKER / ONDAS DE SONIDO";
				desc = "YOSER lanza líneas horizontales de sonido por todo el mapa. YAGO tarda algo más y dispara una estrella de reina de ajedrez por todo el mapa. Pulsa ATACAR o Y/U/Enter.";
				break;
		}

		return {
			spd,
			spd_pips: clamp(Math.round(spd * 1.6), 1, 10) | 0,
			reach: kick_reach,
			reach_pips: clamp(Math.round((kick_reach - 30.0) / 9.0), 1, 10) | 0,
			jump,
			jump_pips: clamp(Math.round(jump - 5.0), 1, 10) | 0,
			weight: weight_val,
			weight_pips: clamp(Math.round(weight_val * 4.8), 1, 10) | 0,
			power: power_dmg,
			power_pips: clamp(Math.round(power_dmg / 1.6), 1, 10) | 0,
			role,
			desc,
		};
	}

	static ULT_DEFAULT = {
		kind: "stampede", title: "STAMPEDE!", cast: 40, dir: 0,
		speed: 16.0, length: 320.0, cows: 16, cow_h: 70.0,
		sprite: "res://sprites/ultimates/cow.png", rider: true,
	};

	static ultimate_for(c_name) {
		const key = String(c_name || "").toUpperCase();
		switch (key) {
			case "DARIA":
				return { ...Fighter.ULT_DEFAULT, kind: "daria_moto", title: "¡A TODO GAS!", cast: 0, duration: 600, rider: false };
			case "ALBA":
				return { ...Fighter.ULT_DEFAULT, dir: 1 };
			case "FRAGA":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "trans_beam", title: "¡RAYO TRANS: LUCAS & VILLALOBOS!",
					cast: 26, duration: 42, reach: 150.0, wave_h: 130.0, rider: false,
				};
			case "PRIETO":
			case "YELLOW":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "desert_dryer", title: "¡DOMINIO DEL DESIERTO ARDIENTE!",
					cast: 28, duration: 45, speed: 40.0,
					buff_duration: 720, debuff_duration: 720,
					wave_h: 180.0, rider: true,
				};
			case "DEDIN":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "undertale", title: "¡ALMA ATRAPADA!",
					cast: 40,
					duration: 720,
					hit_damage: 10.0,
					proj_sprite: "res://sprites/dedin/dedin_ultimate.png",
					boss_sprite: "res://sprites/dedin/dedin_ultimate.png",
					proj_scale: 0.22,
					proj_speed: 6.0,
					spawn_every: 26,
					warn: 24,
					rider: false,
				};
			case "PUJU":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "duel_1v1", title: "¡DUELO AL LÍMITE!",
					cast: 50,
					duration: 600,
					rider: false,
				};
			case "MADELINE":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "celeste_feather", title: "¡PLUMA DORADA: DOBLE DASH!",
					cast: 26,
					buff_duration: 660,
					reach: 170.0,
					rider: false,
				};
			case "YOSERYAGO":
				return {
					...Fighter.ULT_DEFAULT,
					kind: "carnaval",
					title: "¡CUCHAO FUAO PIÑAO!",
					cast: 42,
					hit_damage: 60.0,
					min_parades: 4,
					max_parades: 7,
					rider: false,
				};
			default:
				return {};
		}
	}

	constructor() {
		this.last_medialuna_time = 0;

		this.x = 768.0;
		this.y = 550.0;
		this.vx = 0.0;
		this.vy = 0.0;
		this.facing = 1;
		this.state = Fighter.St.IDLE;
		this.frame = 0;
		this.stun = 0;
		this.hit_flash = 0;
		this.pogo_flash = 0;
		this.fraga_air_cd = 0;
		this.fraga_spear_sfx = 0;
		this.fraga_mace_sfx = false;
		this.fraga_dive_land_t = 0;
		this.moto_timer = 0;
		this.moto_throw = false;
		this.moto_cd = 0;
		this.moto_hit_cd = 0;
		this.hit_slash_fx = 0;
		this.hit_slash_fx_stance = "stand";
		this.double_jump_fx = 0;
		this.hit_done = false;
		this.anim = 0.0;
		this.color = Color.WHITE;
		this.label = "";
		this.moves = Fighter.base_moveset();

		this.grab_cfg = Fighter.grab_stats_for("");
		this.grab_target = null;
		this.grabbed_by = null;
		this.hold_timer = 0;
		this.pummel_cd = 0;
		this.pummel_request = false;
		this.throw_kind = "";
		this.throw_pending = false;

		this.damage_percent = 0.0;
		this.stocks = Fighter.MAX_STOCKS;
		this.invulnerable_timer = 0;
		this.ko_flash_timer = 0;

		this.ult_charge = 0.0;
		this.ult_damage_needed = 100.0;
		this.ult_gain_mult = 1.0;
		this.ult_request = false;
		this.buff_timer = 0;
		this.debuff_timer = 0;
		this.kick_charge_time = 0.0;
		this.max_kick_charge = 10.0;
		this.kick_charge_damage_mult = 1.0;
		this.charging = false;

		this.dash_charges = 1;
		this.dash_dir_x = 0.0;
		this.dash_dir_y = 0.0;

		this.walk_speed = 4.2;
		this.jump_v = -14.5;
		this.double_jump_v = -13.0;
		this.max_jumps = 2;
		this._extra_jumps = 1;
		this.weight = 1.0;

		this.jumps_left = 2;
		this.stance = "stand";
		this.air_attacked = false;
		this.dive_start_y = 0.0;

		this._char_name = "";

		this.inp = { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, ultimate: false, grab: false };
		this.prev = { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, ultimate: false, grab: false };
		this.bot_timer = 0;
		this.bot_action = "idle";

		this.command_buffer = [];
		this.command_buffer_frames = [];
		this.command_facing = 1;
		this.special_request = false;
		this.special_cooldown = 0;

		this.tap_l_timer = 0;
		this.tap_r_timer = 0;
		this.tap_d_timer = 0;
		this.dashing = false;

		this.platforms = [];
		this.on_ground = false;
		this.drop_timer = 0;
	}

	get extra_jumps() {
		return this._extra_jumps;
	}

	set extra_jumps(v) {
		this._extra_jumps = v;
		this.max_jumps = 1 + v;
	}

	get char_name() {
		return this._char_name;
	}

	set char_name(value) {
		this._char_name = value;
		this.moves = Fighter.moveset_for(value);
		this.apply_stats(Fighter.stats_for(value));
		this.grab_cfg = Fighter.grab_stats_for(value);
	}

	apply_stats(s, reset_pct = true) {
		if (s.walk_speed !== undefined) this.walk_speed = Number(s.walk_speed);
		if (s.jump_v !== undefined) this.jump_v = Number(s.jump_v);
		if (s.double_jump_v !== undefined) this.double_jump_v = Number(s.double_jump_v);
		if (s.weight !== undefined) this.weight = Number(s.weight);
		if (s.ult_damage_needed !== undefined) this.ult_damage_needed = Number(s.ult_damage_needed);
		if (s.ult_gain_mult !== undefined) this.ult_gain_mult = Number(s.ult_gain_mult);
		if (s.max_jumps !== undefined) {
			this.max_jumps = s.max_jumps | 0;
			this._extra_jumps = this.max_jumps - 1;
		} else if (s.extra_jumps !== undefined) {
			this._extra_jumps = s.extra_jumps | 0;
			this.max_jumps = 1 + this._extra_jumps;
		}
		this.jumps_left = this.max_jumps;
		if (reset_pct) {
			this.damage_percent = 0.0;
			this.stocks = Fighter.MAX_STOCKS;
			this.ult_charge = 0.0;
		}
	}

	reset_fighter(spawn_x = 768.0, spawn_y = 400.0) {
		this.release_grab();
		this.pummel_request = false;
		this.throw_pending = false;
		this.x = spawn_x;
		this.y = spawn_y;
		this.vx = 0.0;
		this.vy = 0.0;
		this.damage_percent = 0.0;
		this.state = Fighter.St.IDLE;
		this.frame = 0;
		this.stun = 0;
		this.hit_flash = 0;
		this.pogo_flash = 0;
		this.fraga_air_cd = 0;
		this.fraga_spear_sfx = 0;
		this.fraga_mace_sfx = false;
		this.fraga_dive_land_t = 0;
		this.moto_timer = 0;
		this.moto_throw = false;
		this.moto_cd = 0;
		this.moto_hit_cd = 0;
		this.hit_slash_fx = 0;
		this.hit_slash_fx_stance = "stand";
		this.double_jump_fx = 0;
		this.hit_done = false;
		this.on_ground = false;
		this.jumps_left = this.max_jumps;
		this.air_attacked = false;
		this.invulnerable_timer = 90;
		this.charging = false;
		this.kick_charge_time = 0.0;
		this.kick_charge_damage_mult = 1.0;
		this.dash_charges = this.max_dash_charges();
		this.dash_dir_x = 0.0;
		this.dash_dir_y = 0.0;
		this.special_request = false;
		this.special_cooldown = 0;
		this.command_buffer.length = 0;
		this.command_buffer_frames.length = 0;
		this.command_facing = this.facing;
	}

	max_dash_charges() {
		return this.char_name.toUpperCase() === "MADELINE" && this.buff_timer > 0 ? 2 : 1;
	}

	is_madeline() {
		return this.char_name.toUpperCase() === "MADELINE";
	}

	is_hollowknight() {
		return this.char_name.toUpperCase() === "HOLLOWKNIGHT";
	}

	is_yoseryago() {
		return this.char_name.toUpperCase() === "YOSERYAGO";
	}

	// Factor de tamaño del cuerpo (1.0 para todos salvo YOSERYAGO).
	body_scale() {
		return this.is_yoseryago() ? Fighter.YOSE_SCALE : 1.0;
	}

	_start_madeline_dash(grounded) {
		this.dash_charges = Math.max(0, this.dash_charges - 1);
		let dx = (this.inp.right ? 1 : 0) - (this.inp.left ? 1 : 0);
		let dy = (this.inp.down ? 1 : 0) - (this.inp.up ? 1 : 0);
		if (dx === 0 && dy === 0) {
			dx = this.facing;
		}
		if (dx !== 0) this.facing = dx;
		const len = Math.hypot(dx, dy) || 1.0;
		this.dash_dir_x = dx / len;
		this.dash_dir_y = dy / len;

		const dashSpd = this.buff_timer > 0 ? 18.0 : 15.5;
		this.vx = this.dash_dir_x * dashSpd;
		this.vy = this.dash_dir_y * dashSpd;
		if (dy < 0) {
			this.on_ground = false;
		}

		let dashStance;
		if (dy < 0) dashStance = grounded ? "up" : "air_up";
		else if (dy > 0) dashStance = grounded ? "down" : "air_down";
		else dashStance = grounded ? "stand" : "air";

		this.state = Fighter.St.KICK;
		this.stance = dashStance;
		this.frame = 0;
		this.hit_done = false;
		this.drop_timer = 0;
	}

	ult_ready() {
		const u = Fighter.ultimate_for(this.char_name);
		return this.ult_charge >= 100.0 && Object.keys(u).length > 0;
	}

	add_ult_charge(hit_dmg) {
		if (this.state === Fighter.St.ULTIMATE) return;
		const gain_pct = (hit_dmg / Math.max(this.ult_damage_needed, 1.0)) * 100.0 * this.ult_gain_mult;
		this.ult_charge = clamp(this.ult_charge + gain_pct, 0.0, 100.0);
	}

	has_armor() {
		if (!this.grab_cfg.armor) return false;
		if (this.charging) return true;
		if (this.state === Fighter.St.GRAB) {
			return this.frame <= (this.grab_cfg.startup | 0) + (this.grab_cfg.active | 0);
		}
		return false;
	}

	is_invulnerable() {
		return this.invulnerable_timer > 0 || this.state === Fighter.St.KO;
	}

	is_attack_state() {
		return this.state === Fighter.St.PUNCH || this.state === Fighter.St.KICK;
	}

	is_special_state() {
		return this.state === Fighter.St.SPECIAL;
	}

	is_down() {
		return this.state === Fighter.St.KO || this.state === Fighter.St.KNOCKDOWN;
	}

	can_be_hit() {
		return !this.is_down() && !this.is_invulnerable() && this.state !== Fighter.St.ULTIMATE && this.state !== Fighter.St.GRABBED;
	}

	crouching() {
		if (!this.on_ground) return false;
		if (this.state === Fighter.St.CROUCH) return true;
		if (this.is_attack_state()) {
			return this.stance === "crouch" || this.stance === "down";
		}
		return false;
	}

	attack_kind() {
		return this.state === Fighter.St.KICK ? "kick" : "punch";
	}

	data() {
		const k = this.attack_kind();
		if (this.moves[k]) {
			if (this.moves[k][this.stance]) return this.moves[k][this.stance];
			if (this.stance.startsWith("air") && this.moves[k].air) return this.moves[k].air;
			if (this.moves[k].stand) return this.moves[k].stand;
		}
		return Fighter.base_moveset().punch.stand;
	}

	hurtbox() {
		if (this.is_madeline()) {
			if (this.crouching()) {
				return new Rect2(this.x - 14.0, this.y - 30.0, 28.0, 30.0);
			}
			return new Rect2(this.x - 14.0, this.y - 56.0, 28.0, 56.0);
		}
		const k = this.body_scale();
		if (this.crouching()) {
			if (this.char_name.toUpperCase() === "ALBA") {
				return new Rect2(this.x - 16.0, this.y - 32.0, 32.0, 32.0);
			}
			return new Rect2(this.x - 18.0 * k, this.y - 55.0 * k, 36.0 * k, 55.0 * k);
		}
		return new Rect2(this.x - 18.0 * k, this.y - 110.0 * k, 36.0 * k, 110.0 * k);
	}

	yose_beam_center() {
		const dt = this.data();
		return new Vector2(this.x, this.y + Number(dt.hy ?? -44.0 * Fighter.YOSE_SCALE));
	}

	atk_rect() {
		const dt = this.data();
		const w = Number(dt.reach ?? 60.0);
		if (this.is_madeline() && this.state === Fighter.St.KICK) {
			const h = Number(dt.hh ?? 52.0);
			const rx = this.x - w * 0.5 + this.dash_dir_x * 12.0;
			const ry = this.y - 28.0 - h * 0.5 + this.dash_dir_y * 12.0;
			return new Rect2(rx, ry, w, h);
		}
		if (this.is_yoseryago()) {
			const c = this.yose_beam_center();
			const hh = Number(dt.hh ?? 36.0);
			if (this.state === Fighter.St.PUNCH) {
				return new Rect2(0.0, 0.0, Fighter.WORLD_W, Fighter.WORLD_H);
			}
			return new Rect2(0.0, c.y - hh * 0.5, Fighter.WORLD_W, hh);
		}
		let rx;
		if (this.stance === "up" || this.stance === "air_up" || this.stance === "down" || this.stance === "crouch" || this.stance === "air_down" || this.stance === "air_dive") {
			rx = this.x - w * 0.5;
		} else {
			rx = this.facing === 1 ? this.x + 8.0 : this.x - 8.0 - w;
		}
		return new Rect2(rx, this.y + Number(dt.hy ?? -90.0), w, Number(dt.hh ?? 30.0));
	}

	atk_hits(rect) {
		if (!this.is_yoseryago() || this.state !== Fighter.St.PUNCH) {
			return this.atk_rect().intersects(rect);
		}
		// YAGO: estrella de reina de ajedrez (horizontal, vertical y dos diagonales por todo el mapa).
		const dt = this.data();
		const r = Number(dt.hh ?? 36.0) * 0.5;
		const c = this.yose_beam_center();
		const x0 = rect.position.x;
		const y0 = rect.position.y;
		const x1 = rect.end.x;
		const y1 = rect.end.y;
		if (y1 >= c.y - r && y0 <= c.y + r) return true;
		if (x1 >= c.x - r && x0 <= c.x + r) return true;
		const diagMargin = r * Math.SQRT2;
		const d1 = c.x - c.y;
		if ((x0 - y1) - d1 <= diagMargin && (x1 - y0) - d1 >= -diagMargin) return true;
		const d2 = c.x + c.y;
		if ((x0 + y0) - d2 <= diagMargin && (x1 + y1) - d2 >= -diagMargin) return true;
		return false;
	}

	grab_active() {
		const s = this.grab_cfg.startup | 0;
		return this.state === Fighter.St.GRAB && this.frame > s && this.frame <= s + (this.grab_cfg.active | 0);
	}

	grab_rect() {
		const w = Number(this.grab_cfg.reach);
		const h = this.is_madeline() ? 50.0 : Number(this.grab_cfg.h ?? 85.0);
		const rx = this.facing === 1 ? this.x + 4.0 : this.x - 4.0 - w;
		return new Rect2(rx, this.y - 5.0 - h, w, h);
	}

	_start_grab() {
		this.state = Fighter.St.GRAB;
		this.frame = 0;
		this.hit_done = false;
		this.vx = 0.0;
		this.vy = 0.0;
		this.drop_timer = 0;
	}

	release_grab(free_victim = true) {
		const t = this.grab_target;
		this.grab_target = null;
		this.hold_timer = 0;
		if (t != null) {
			t.grabbed_by = null;
			if (free_victim && t.state === Fighter.St.GRABBED) {
				t.state = Fighter.St.IDLE;
				t.frame = 0;
				t.invulnerable_timer = Math.max(t.invulnerable_timer, 12);
			}
		}
	}

	is_active() {
		if (!this.is_attack_state()) return false;
		const dt = this.data();
		return this.frame > (dt.startup | 0) && this.frame <= (dt.startup | 0) + (dt.active | 0);
	}

	atk_extension() {
		const dt = this.data();
		const s = dt.startup | 0;
		const a = dt.active | 0;
		const r = dt.recovery | 0;
		if (this.frame <= s) {
			return 0.2 + 0.3 * this.frame / s;
		}
		if (this.frame <= s + a) {
			return 1.0;
		}
		return lerp(1.0, 0.2, clamp((this.frame - s - a) / r, 0.0, 1.0));
	}

	fall_amount() {
		if (this.state === Fighter.St.KO) return 1.0;
		if (this.state !== Fighter.St.KNOCKDOWN) return 0.0;
		if (this.frame < Fighter.KD_LIE_FRAMES) {
			return clamp(this.frame / Fighter.KD_FALL_FRAMES, 0.0, 1.0);
		}
		return clamp(1.0 - (this.frame - Fighter.KD_LIE_FRAMES) / Fighter.KD_RISE_FRAMES, 0.0, 1.0);
	}

	_command_token() {
		const left = Boolean(this.inp.left);
		const right = Boolean(this.inp.right);
		const down = Boolean(this.inp.down);
		const up = Boolean(this.inp.up);
		const fwd = this.command_facing;

		if (up) return "U";
		if (down) {
			if ((right && fwd === 1) || (left && fwd === -1)) return "DF";
			if ((left && fwd === 1) || (right && fwd === -1)) return "DB";
			return "D";
		}
		if (left || right) {
			return ((right && fwd === 1) || (left && fwd === -1)) ? "F" : "B";
		}
		return "N";
	}

	_push_command_token(token) {
		if (this.command_buffer.length === 0 && token !== "N") {
			this.command_facing = this.facing;
		}
		if (this.command_buffer.length === 0 || this.command_buffer[this.command_buffer.length - 1] !== token) {
			this.command_buffer.push(token);
			this.command_buffer_frames.push(this.frame);
		}
		while (this.command_buffer.length > Fighter.COMMAND_BUFFER_MAX) {
			this.command_buffer.shift();
			this.command_buffer_frames.shift();
		}
		for (let i = this.command_buffer_frames.length - 1; i >= 0; i--) {
			if (this.frame - this.command_buffer_frames[i] > Fighter.COMMAND_BUFFER_MAX) {
				this.command_buffer.splice(i, 1);
				this.command_buffer_frames.splice(i, 1);
			}
		}
	}

	_start_special() {
		this.state = Fighter.St.SPECIAL;
		this.stance = "stand";
		this.frame = 0;
		this.hit_done = true;
		this.vx = 0.0;
		this.vy = 0.0;
		this.drop_timer = 0;
		this.special_request = true;
		this.special_cooldown = 18;
		this.command_buffer.length = 0;
		this.command_buffer_frames.length = 0;
		this.command_facing = this.facing;
	}

	// DARIA no puede lanzar moto en cooldown ni mientras va en modo moto
	_daria_moto_locked() {
		if (this.char_name.toUpperCase() !== "DARIA") return false;
		return this.moto_timer > 0 || (this.moto_cd | 0) > 0;
	}

	_start_attack(new_state, new_stance) {
		if (new_state === Fighter.St.KICK) this.kick_event = new_stance;
		this.state = new_state;
		this.stance = new_stance;
		this.frame = 0;
		this.hit_done = false;
		// DARIA: la patada lanza la moto en vez de golpear cuerpo a cuerpo
		if (this.char_name.toUpperCase() === "DARIA" && new_state === Fighter.St.KICK) {
			this.hit_done = true;
			this.moto_throw = true;
			this.moto_cd = Fighter.DARIA_MOTO_CD;
		}
		// Sonido spear para la patada aérea que impulsa a Fraga
		if (this.char_name.toUpperCase() === "FRAGA" && new_state === Fighter.St.KICK && new_stance === "air_dash") {
			this.fraga_spear_sfx = 2;
		}
		if (new_stance.startsWith("air")) {
			this.air_attacked = true;
			if (new_stance === "air_dive") this.dive_start_y = this.y;
			const mv_data = this.data();
			if (mv_data.air_vy !== undefined) {
				this.vy = Number(mv_data.air_vy);
			} else if (new_state === Fighter.St.KICK) {
				if (new_stance === "air_up" || this.inp.up) {
					this.vy = Math.min(this.vy, -11.5);
				} else if (new_stance === "air" || new_stance === "air_side") {
					this.vy = Math.min(this.vy, -3.5);
				}
			}
		} else {
			this.vx = 0.0;
			this.vy = 0.0;
			this.drop_timer = 0;
		}
	}

	_supported() {
		for (const r of this.platforms) {
			if (Math.abs(r.position.y - this.y) < 1.5 && this.x >= r.position.x - Fighter.PLAT_EDGE && this.x <= r.end.x + Fighter.PLAT_EDGE) {
				return true;
			}
		}
		return false;
	}

	_landing_y(prev_y, new_y) {
		let best = -1.0;
		for (let i = 0; i < this.platforms.length; i++) {
			const r = this.platforms[i];
			const is_main_stage = i === 0;
			if (this.drop_timer > 0 && !is_main_stage) continue;
			const sy = r.position.y;
			const prev_sy = r._prevY ?? sy;
			if (prev_y <= prev_sy + 0.01 && new_y >= sy && this.x >= r.position.x - Fighter.PLAT_EDGE && this.x <= r.end.x + Fighter.PLAT_EDGE) {
				if (best < 0.0 || sy < best) best = sy;
			}
		}
		return best;
	}

	check_blast_zones() {
		return this.x < Fighter.STAGE_L || this.x > Fighter.STAGE_R || this.y < Fighter.BLAST_TOP || this.y > Fighter.BLAST_BOTTOM;
	}

	_now_ms() {
		return typeof performance !== "undefined" ? performance.now() : Date.now();
	}

	_hcf_kick_detected() {
		if (this.char_name.toUpperCase() !== "FRAGA" || !this.inp.kick) return false;
		const current_time = this._now_ms();
		if (current_time - this.last_medialuna_time < Fighter.COOLDOWN_MS) return false;
		if (this.command_buffer.length < 2) return false;

		const start = Math.max(0, this.command_buffer.length - 15);
		let stage_f = 0;
		let stage_b = 0;
		let last_valid_frame = -999;

		for (let i = start; i < this.command_buffer.length; i++) {
			const tok = this.command_buffer[i];
			switch (stage_f) {
				case 0:
					if (tok === "D" || tok === "DB" || tok === "DF") stage_f = 1;
					break;
				case 1:
					if (tok === "DF") stage_f = 2;
					else if (tok === "F") {
						stage_f = 3;
						last_valid_frame = this.command_buffer_frames[i];
					} else if (tok === "U" || tok === "B") stage_f = 0;
					break;
				case 2:
					if (tok === "F") {
						stage_f = 3;
						last_valid_frame = this.command_buffer_frames[i];
					}
					break;
				case 3:
					if (tok === "F") last_valid_frame = this.command_buffer_frames[i];
					break;
			}

			switch (stage_b) {
				case 0:
					if (tok === "D" || tok === "DB" || tok === "DF") stage_b = 1;
					break;
				case 1:
					if (tok === "DB") stage_b = 2;
					else if (tok === "B") {
						stage_b = 3;
						last_valid_frame = this.command_buffer_frames[i];
					} else if (tok === "U" || tok === "F") stage_b = 0;
					break;
				case 2:
					if (tok === "B") {
						stage_b = 3;
						last_valid_frame = this.command_buffer_frames[i];
					}
					break;
				case 3:
					if (tok === "B") last_valid_frame = this.command_buffer_frames[i];
					break;
			}
		}

		return (stage_f >= 3 || stage_b >= 3) && (this.frame - last_valid_frame) <= Fighter.HCF_KICK_WINDOW;
	}

	tick(_opp) {
		const St = Fighter.St;
		const p_punch = Boolean(this.inp.punch) && !Boolean(this.prev.punch);
		const p_kick = Boolean(this.inp.kick) && !Boolean(this.prev.kick);
		const p_ult = Boolean(this.inp.ultimate) && !Boolean(this.prev.ultimate);
		const p_left = Boolean(this.inp.left) && !Boolean(this.prev.left);
		const p_right = Boolean(this.inp.right) && !Boolean(this.prev.right);
		const p_down = Boolean(this.inp.down) && !Boolean(this.prev.down);
		const p_jump = Boolean(this.inp.jump) && !Boolean(this.prev.jump);
		const p_up = Boolean(this.inp.up) && !Boolean(this.prev.up);
		const p_grab = Boolean(this.inp.grab) && !Boolean(this.prev.grab);

		if (this.special_cooldown > 0) this.special_cooldown -= 1;
		this._push_command_token(this._command_token());

		if (this.tap_l_timer > 0) this.tap_l_timer -= 1;
		if (this.tap_r_timer > 0) this.tap_r_timer -= 1;
		if (this.tap_d_timer > 0) this.tap_d_timer -= 1;
		if (this.drop_timer > 0) this.drop_timer -= 1;
		if (this.invulnerable_timer > 0) this.invulnerable_timer -= 1;
		if (this.hit_flash > 0) this.hit_flash -= 1;
		if (this.pogo_flash > 0) this.pogo_flash -= 1;
		if ((this.fraga_air_cd | 0) > 0) this.fraga_air_cd -= 1;
		if ((this.fraga_dive_land_t | 0) > 0) this.fraga_dive_land_t -= 1;
		if (this.hit_slash_fx > 0) this.hit_slash_fx -= 1;
		if (this.double_jump_fx > 0) this.double_jump_fx -= 1;
		if (this.state !== St.HIT && this.stun > 0) this.stun = 0;
		if (this.ko_flash_timer > 0) this.ko_flash_timer -= 1;
		if (this.buff_timer > 0) this.buff_timer -= 1;
		if (this.moto_timer > 0) this.moto_timer -= 1;
		if ((this.moto_cd | 0) > 0) this.moto_cd -= 1;
		if ((this.moto_hit_cd | 0) > 0) this.moto_hit_cd -= 1;
		if (this.debuff_timer > 0) {
			this.debuff_timer -= 1;
			if (this.debuff_timer % 60 === 0) {
				this.damage_percent = clamp(this.damage_percent + 2.0, 0.0, 999.0);
			}
		}

		let double_down = false;
		if (p_down) {
			if (this.tap_d_timer > 0) double_down = true;
			this.tap_d_timer = 15;
		}

		const dirx = (this.inp.right ? 1 : 0) - (this.inp.left ? 1 : 0);
		this.dashing = false;

		this.prev = { ...this.inp };
		this.frame += 1;

		if (this.on_ground && this.state !== St.GRABBED && (this.vy < 0.0 || !this._supported())) {
			this.on_ground = false;
			this.jumps_left = this.max_jumps - 1;
		}
		const grounded = this.on_ground;

		let eff_spd = this.walk_speed;
		if (this.buff_timer > 0) eff_spd *= 1.45;
		if (this.moto_timer > 0) eff_spd *= 2.0;
		if (this.debuff_timer > 0) eff_spd *= 0.55;

		if (this.charging && (!grounded || !(this.state === St.IDLE || this.state === St.WALK || this.state === St.CROUCH))) {
			this.charging = false;
			this.kick_charge_time = 0.0;
		}
		if (this.state === St.HIT || this.state === St.KNOCKDOWN || this.state === St.KO || this.state === St.ULTIMATE) {
			this.kick_charge_damage_mult = 1.0;
		}

		switch (this.state) {
			case St.IDLE:
			case St.WALK:
			case St.CROUCH:
				if (grounded) {
					this.dash_charges = this.max_dash_charges();
					if (dirx !== 0) this.facing = dirx;
					const upperName = this.char_name.toUpperCase();
					const can_kick = upperName !== "PRIETO" && upperName !== "YELLOW" && upperName !== "MADELINE" && !this._daria_moto_locked();
					const atk = p_punch ? St.PUNCH : (p_kick && can_kick ? St.KICK : St.IDLE);

					let can_drop = false;
					for (let i = 1; i < this.platforms.length; i++) {
						const r = this.platforms[i];
						if (Math.abs(r.position.y - this.y) < 1.5 && this.x >= r.position.x - Fighter.PLAT_EDGE && this.x <= r.end.x + Fighter.PLAT_EDGE) {
							can_drop = true;
							break;
						}
					}

					const is_prieto = upperName === "PRIETO" || upperName === "YELLOW";
					if (upperName === "FRAGA" && p_kick && this.special_cooldown <= 0 && this._hcf_kick_detected()) {
						this.charging = false;
						this.kick_charge_time = 0.0;
						this.last_medialuna_time = this._now_ms();
						this._start_special();
					} else if (p_ult && this.ult_ready()) {
						this.charging = false;
						this.kick_charge_time = 0.0;
						this.state = St.ULTIMATE;
						this.frame = 0;
						this.vx = 0.0;
						this.ult_request = true;
						this.ult_charge = 0.0;
					} else if (p_grab && !this.charging) {
						this._start_grab();
					} else if (is_prieto && this.charging && !this.inp.kick) {
						this.kick_charge_damage_mult = 1.0 + (this.kick_charge_time / this.max_kick_charge) * 3.0;
						this.charging = false;
						this.kick_charge_time = 0.0;
						const rel_stance = this.inp.up ? "up" : (this.inp.down ? "crouch" : "stand");
						this._start_attack(St.PUNCH, rel_stance);
					} else if (is_prieto && this.inp.kick && (this.charging || p_kick)) {
						this.charging = true;
						this.kick_charge_time = Math.min(this.kick_charge_time + 1.0 / 60.0, this.max_kick_charge);
						this.vx = 0.0;
						this.dashing = false;
						this.state = this.inp.down ? St.CROUCH : St.IDLE;
						if (dirx !== 0) this.facing = dirx;
					} else if (this.is_madeline() && p_kick && this.dash_charges > 0) {
						this._start_madeline_dash(true);
					} else if (atk !== St.IDLE) {
						const atk_stance = this.inp.up ? "up" : (this.inp.down ? "crouch" : "stand");
						this._start_attack(atk, atk_stance);
					} else if (p_jump) {
						this.state = St.JUMP;
						this.vy = this.jump_v;
						this.on_ground = false;
						this.air_attacked = false;
						this.jumps_left = this.max_jumps - 1;
						this.vx = dirx * eff_spd * (this.dashing ? 1.3 : 1.0);
					} else if (double_down && can_drop) {
						this.state = St.JUMP;
						this.on_ground = false;
						this.drop_timer = Fighter.DROP_FRAMES;
						this.vy = 2.0;
						this.vx = 0.0;
						this.air_attacked = false;
						this.jumps_left = this.max_jumps - 1;
						this.dashing = false;
					} else if (this.inp.down) {
						this.state = St.CROUCH;
						this.vx = 0.0;
						this.dashing = false;
					} else if (dirx !== 0) {
						this.state = St.WALK;
						this.vx = dirx * eff_spd * (this.dashing ? 1.5 : 1.0);
						this.anim += 0.35 * (this.dashing ? 1.5 : 1.0);
					} else {
						this.state = St.IDLE;
						this.vx = 0.0;
					}
				} else {
					this.state = St.JUMP;
					this.air_attacked = false;
				}
				break;

			case St.PUNCH:
			case St.KICK: {
				if (this.is_madeline() && this.state === St.KICK) {
					// Celeste dash travel & wavedash jump-cancel
					const dashSpd = this.buff_timer > 0 ? 18.0 : 15.5;
					if (this.frame <= 13) {
						if (grounded && Math.abs(this.dash_dir_x) > 0.1 && this.dash_dir_y >= 0.0) {
							this.vx = Math.sign(this.dash_dir_x) * dashSpd;
							this.vy = 0.0;
						} else {
							this.vx = this.dash_dir_x * dashSpd;
							this.vy = this.dash_dir_y * dashSpd;
						}
					} else {
						this.vx *= 0.84;
						this.vy *= 0.84;
						if (p_kick && this.dash_charges > 0) {
							this._start_madeline_dash(grounded);
							break;
						}
					}
					if (p_jump && (grounded || (this.dash_dir_y > 0.2 && this.jumps_left > 0))) {
						// Celeste wavedash / hyperdash jump-cancel!
						if (grounded) this.dash_charges = this.max_dash_charges();
						else this.jumps_left = Math.max(0, this.jumps_left - 1);
						const waveDir = dirx !== 0 ? dirx : (Math.abs(this.dash_dir_x) > 0.1 ? Math.sign(this.dash_dir_x) : this.facing);
						const waveSpd = this.buff_timer > 0 ? 13.0 : 11.5;
						this.state = St.JUMP;
						this.vy = this.jump_v * 0.95;
						this.vx = waveDir * waveSpd;
						this.facing = waveDir;
						this.on_ground = false;
						this.air_attacked = false;
						this.frame = 0;
						break;
					}
					const dtM = this.data();
					if (this.frame >= (dtM.startup | 0) + (dtM.active | 0) + (dtM.recovery | 0)) {
						this.vx *= 0.6;
						this.vy *= 0.6;
						this.state = grounded ? St.IDLE : St.JUMP;
						if (grounded) this.dash_charges = this.max_dash_charges();
					}
					break;
				}
				if (this.stance === "air_dash") {
					// FRAGA: propulsado hacia donde mira
					this.vx = this.facing * Fighter.FRAGA_AIR_DASH_SPEED * (this.buff_timer > 0 ? 1.2 : 1.0);
					this.vy = 0.0;
				} else if (this.stance === "air_dive") {
					if (this.on_ground && this.char_name.toUpperCase() === "FRAGA" && this.hit_done) {
						// Mantener pose del mazazo tras aterrizar (0.5s)
						this.vx = 0.0;
						this.vy = 0.0;
						// congelar frame para que no termine por recovery
						const dtDive = this.data();
						this.frame = (dtDive.startup | 0) + (dtDive.active | 0);
						if ((this.fraga_dive_land_t | 0) <= 0) {
							this.state = St.IDLE;
							this.stance = "stand";
							this.vx = 0.0;
						}
						break;
					}
					// FRAGA: picado recto hacia abajo
					this.vx = 0.0;
					this.vy = Fighter.FRAGA_DIVE_SPEED;
				} else if (this.stance.startsWith("air")) {
					if (dirx !== 0) {
						this.vx = lerp(this.vx, dirx * eff_spd * 0.95, 0.14);
						this.facing = dirx;
					}
				} else {
					this.vx = 0.0;
				}
				const dt = this.data();
				if (this.frame >= (dt.startup | 0) + (dt.active | 0) + (dt.recovery | 0)) {
					this.kick_charge_damage_mult = 1.0;
					this.state = (this.stance.startsWith("air") && !grounded) ? St.JUMP : St.IDLE;
				}
				break;
			}

			case St.HIT:
				this.stun -= 1;
				this.vx *= 0.92;
				this.vy *= 0.98;
				if (this.stun <= 0) {
					this.state = grounded ? St.IDLE : St.JUMP;
				}
				break;

			case St.KNOCKDOWN:
				this.vx *= 0.88;
				if (grounded && this.frame >= Fighter.KD_LIE_FRAMES + Fighter.KD_RISE_FRAMES) {
					this.state = St.IDLE;
					this.vx = 0.0;
				}
				break;

			case St.KO:
				this.vx *= 0.95;
				this.vy *= 0.95;
				break;

			case St.JUMP:
				if (dirx !== 0) {
					this.vx = lerp(this.vx, dirx * eff_spd * (this.dashing ? 1.2 : 1.0), 0.16);
					this.facing = dirx;
				}
				if (p_jump && this.jumps_left > 0) {
					this.vy = this.double_jump_v;
					this.jumps_left -= 1;
					this.air_attacked = false;
					this.frame = 0;
					// Brief Monarch-Wings flourish on the Knight's second jump.
					if (this.is_hollowknight()) this.double_jump_fx = 52;
					if (dirx !== 0) {
						this.vx = dirx * eff_spd * (this.dashing ? 1.3 : 1.0);
					}
				}
				if (this.is_madeline() && p_kick && this.dash_charges > 0) {
					this._start_madeline_dash(false);
				} else if (this.char_name.toUpperCase() === "FRAGA") {
					// Patada en el aire: impulso hacia delante, o picado si pulsa abajo
					if (p_kick) {
						if ((this.fraga_air_cd | 0) <= 0) {
							if (dirx !== 0) this.facing = dirx;
							const stance = this.inp.down ? "air_dive" : "air_dash";
							this._start_attack(St.KICK, stance);
							if (stance === "air_dash") {
								this.fraga_air_cd = 24; // 0,4 s a 60 fps
								this.fraga_spear_sfx = 2; // disparar en _sound_events al entrar en KICK
							}
						}
					}
				} else if (!this.air_attacked) {
					const upperName = this.char_name.toUpperCase();
					const can_kick_air = upperName !== "PRIETO" && upperName !== "YELLOW" && upperName !== "MADELINE" && !this._daria_moto_locked();
					const air_atk = p_punch ? St.PUNCH : (p_kick && can_kick_air ? St.KICK : St.IDLE);
					if (air_atk !== St.IDLE) {
						if (dirx !== 0) this.facing = dirx;
						const air_stance = this.inp.up ? "air_up" : (this.inp.down ? "air_down" : "air");
						this._start_attack(air_atk, air_stance);
					}
				}
				break;

			case St.SPECIAL:
				this.vx = 0.0;
				if (this.frame >= 24) {
					this.state = grounded ? St.IDLE : St.JUMP;
					this.frame = 0;
				}
				break;

			case St.ULTIMATE:
				this.vx = 0.0;
				break;

			case St.GRAB: {
				const lunge = Number(this.grab_cfg.lunge ?? 0.0);
				if (lunge > 0.0 && this.frame <= (this.grab_cfg.startup | 0) + (this.grab_cfg.active | 0)) {
					this.vx = this.facing * lunge;
				} else {
					this.vx = 0.0;
				}
				if (this.frame >= (this.grab_cfg.startup | 0) + (this.grab_cfg.active | 0) + (this.grab_cfg.recovery | 0)) {
					this.state = grounded ? St.IDLE : St.JUMP;
				}
				break;
			}

			case St.HOLD:
				this.vx = 0.0;
				if (this.pummel_cd > 0) this.pummel_cd -= 1;
				this.hold_timer -= 1;
				if (this.grab_target == null || this.hold_timer <= 0) {
					this.release_grab();
					this.state = St.IDLE;
					this.frame = 0;
				} else if (this.frame > 4) {
					let kind = "";
					if (p_up) kind = "up";
					else if (p_down) kind = "down";
					else if (p_left || p_right) {
						kind = ((p_right && this.facing === 1) || (p_left && this.facing === -1)) ? "fwd" : "back";
					}
					if (kind !== "") {
						this.throw_kind = kind;
						this.throw_pending = true;
						if (kind === "back") this.facing = -this.facing;
						this.state = St.THROW;
						this.frame = 0;
					} else if (
						(p_punch || this.inp.punch || ((this.char_name.toUpperCase() === "PRIETO" || this.char_name.toUpperCase() === "YELLOW") && p_kick))
						&& this.pummel_cd <= 0
					) {
						this.pummel_request = true;
						this.pummel_cd = this.grab_cfg.pummel_cd ?? 14;
					}
				}
				break;

			case St.GRABBED:
				this.vx = 0.0;
				this.vy = 0.0;
				if (this.grabbed_by == null) {
					this.state = St.IDLE;
					this.frame = 0;
				} else if (p_punch || p_kick || p_jump || p_left || p_right || p_down) {
					this.grabbed_by.hold_timer -= 6;
				}
				break;

			case St.THROW:
				this.vx = 0.0;
				if (this.frame >= Fighter.THROW_FRAMES) {
					this.state = St.IDLE;
				}
				break;
		}

		const dashingMadeline = this.is_madeline() && this.state === St.KICK && this.frame <= 13;
		const fragaAirMove = this.state === St.KICK && (this.stance === "air_dash" || this.stance === "air_dive");
		if (!this.on_ground && !dashingMadeline && !fragaAirMove) {
			if (this.vy < 0.0) this.vy += Fighter.GRAVITY_UP;
			else this.vy += Fighter.GRAVITY_FALL;
		}
		this.x += this.vx;
		if (!this.on_ground) {
			const prev_y = this.y;
			this.y += this.vy;
			if (this.vy >= 0.0) {
				const land_y = this._landing_y(prev_y, this.y);
				if (land_y >= 0.0) {
					this.y = land_y;
					this.vy = 0.0;
					this.on_ground = true;
					this.jumps_left = this.max_jumps;
					this.dash_charges = this.max_dash_charges();
					this.air_attacked = false;
					const wasFragaDive = this.char_name.toUpperCase() === "FRAGA" && this.state === St.KICK && this.stance === "air_dive";
					if (wasFragaDive) {
						// Aterriza el mazazo: mantener pose 0.5s en el suelo
						this.state = St.KICK;
						this.stance = "air_dive";
						this.hit_done = true;
						this.vx = 0.0;
						this.fraga_dive_land_t = 30;
						this.frame = (this.data().startup | 0) + (this.data().active | 0);
					} else if (this.state === St.JUMP || (this.is_attack_state() && this.stance.startsWith("air"))) {
						if (this.is_madeline() && this.state === St.KICK && this.frame <= 13 && Math.abs(this.dash_dir_x) > 0.1) {
							this.stance = this.dash_dir_y > 0.2 ? "down" : "stand";
						} else {
							this.state = St.IDLE;
							this.vx = 0.0;
						}
					}
				}
			}
		}
	}
}

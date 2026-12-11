import { randiRange } from "./core.js";
import { Fighter } from "./fighter.js";

export class BotAI {
	static Difficulty = Object.freeze({
		FACIL: 0,
		MEDIO: 1,
		DIFICIL: 2,
	});

	static _stage_bounds(me) {
		const main = (me.platforms && me.platforms.length > 0) ? me.platforms[0] : null;
		const stage_l = main ? main.position.x : 320.0;
		const stage_r = main ? main.end.x : 1216.0;
		const stage_y = main ? main.position.y : 600.0;
		return { stage_l, stage_r, stage_y, center_x: (stage_l + stage_r) * 0.5 };
	}

	static _has_floor_below(me) {
		if (!me.platforms || me.platforms.length === 0) return true;
		for (const r of me.platforms) {
			if (r.position.y >= me.y - 4.0 && me.x >= r.position.x + 12.0 && me.x <= r.end.x - 12.0) {
				return true;
			}
		}
		return false;
	}

	// ---------- Navegación por plataformas (saltar / escalar / bajar) ----------
	static _platform_under(me) {
		if (!me.platforms) return -1;
		for (let k = 0; k < me.platforms.length; k++) {
			const r = me.platforms[k];
			if (Math.abs(r.position.y - me.y) < 1.5 && me.x >= r.position.x - 8.0 && me.x <= r.position.x + r.size.x + 8.0) return k;
		}
		return -1;
	}

	// Mejor plataforma por encima de `me` que pueda alcanzar con `reach` px de salto
	// y que acerque al bot a `opp` sin pasarse de altura.
	static _pick_platform(me, opp, reach, min_gap = 20.0) {
		let best = null;
		let best_score = Infinity;
		for (const r of me.platforms) {
			const l = r.position.x;
			const rr = r.position.x + r.size.x;
			const py = r.position.y;
			const gap = me.y - py;
			if (gap < min_gap || gap > reach) continue;
			if (py < opp.y - 40.0) continue;
			const hx = opp.x < l ? l - opp.x : (opp.x > rr ? opp.x - rr : 0.0);
			const mx = me.x < l ? l - me.x : (me.x > rr ? me.x - rr : 0.0);
			const score = hx + Math.abs(py - opp.y) * 1.2 + mx * 0.3;
			if (score < best_score) {
				best_score = score;
				best = r;
			}
		}
		return best;
	}

	static _nav(me, opp, difficulty) {
		if (!me.platforms || me.platforms.length === 0) return null;
		const St = Fighter.St;
		const i = {
			left: false, right: false, up: false, down: false,
			jump: false, punch: false, kick: false, ultimate: false, grab: false,
		};
		const clampf = (v, a, b) => Math.max(a, Math.min(b, v));
		const steer = (tx) => {
			if (tx - me.x > 8.0) i.right = true;
			else if (tx - me.x < -8.0) i.left = true;
		};

		// Secuencia de "doble toque abajo" para atravesar una plataforma
		if ((me.bot_drop_t | 0) > 0) {
			if (!me.on_ground || me.state === St.JUMP) {
				me.bot_drop_t = 0;
				return null;
			}
			me.bot_drop_t += 1;
			if (me.bot_drop_t === 3) i.down = true;
			if (me.bot_drop_t >= 4) me.bot_drop_t = 0;
			return i;
		}

		if (me.state !== St.IDLE && me.state !== St.WALK && me.state !== St.CROUCH && me.state !== St.JUMP) return null;

		const dist = Math.abs(opp.x - me.x);
		const h = me.y - opp.y; // > 0: el rival está más arriba
		const react = difficulty === BotAI.Difficulty.FACIL ? 0.25 : (difficulty === BotAI.Difficulty.MEDIO ? 0.6 : 1.0);
		const can_double = difficulty !== BotAI.Difficulty.FACIL && (me.max_jumps | 0) > 1;
		const G2 = 2.0 * 0.65;
		const jv = Number(me.jump_v) || -14.0;
		const dv = Number(me.double_jump_v) || -13.0;
		const j1 = 0.85 * jv * jv / G2;
		const j2 = 0.85 * dv * dv / G2;

		// Rival más arriba: escalar plataformas
		if (h > 55.0 && !(dist < 90.0 && h < 120.0) && !(me.ult_ready() && dist < 200.0 && h < 130.0)) {
			if (me.on_ground) {
				const P = BotAI._pick_platform(me, opp, j1 + (can_double ? j2 : 0.0));
				if (!P) return null;
				const l = P.position.x;
				const rr = P.position.x + P.size.x;
				// Distancia horizontal hasta la plataforma; si es corta, se salta con impulso lateral
				const hx = me.x < l + 15.0 ? (l + 15.0 - me.x) : (me.x > rr - 15.0 ? (me.x - (rr - 15.0)) : 0.0);
				const max_hx = (Number(me.walk_speed) || 4.2) * (me.y - P.position.y > j1 ? 40.0 : 28.0);
				if (hx <= max_hx) {
					// En rango: esperar (sin caminar) hasta que "reaccione" y saltar con impulso lateral
					if (Math.random() < react) {
						steer(hx > 0.0 ? (me.x < l ? l + 25.0 : rr - 25.0) : clampf(opp.x, l + 25.0, rr - 25.0));
						i.jump = true;
					}
				} else {
					steer(me.x < l ? l + 25.0 : rr - 25.0);
				}
				return i;
			}

			const rise = me.vy < 0.0 ? 0.9 * me.vy * me.vy / G2 : 0.0;
			const reach_air = rise + ((me.jumps_left | 0) > 0 && can_double ? j2 : 0.0);
			const P = BotAI._pick_platform(me, opp, reach_air, 3.0);
			if (P) {
				const l = P.position.x;
				const rr = P.position.x + P.size.x;
				steer(clampf(opp.x, l + 25.0, rr - 25.0));
				const gap = me.y - P.position.y;
				if (me.vy > -1.0 && (me.jumps_left | 0) > 0 && can_double && gap > 2.0 && gap <= j2 + 4.0 && Math.random() < react) {
					i.jump = true;
				}
				return i;
			}

			// Ya estamos por encima: caer encima de una plataforma cercana
			{
				let land = null;
				for (const r of me.platforms) {
					const d = r.position.y - me.y;
					const lhx = me.x < r.position.x ? r.position.x - me.x : (me.x > r.position.x + r.size.x ? me.x - (r.position.x + r.size.x) : 0.0);
					if (d >= -2.0 && d <= 220.0 && lhx <= 90.0) {
						if (!land || r.position.y < land.position.y) land = r;
					}
				}
				if (land) {
					const ll = land.position.x;
					const lr = land.position.x + land.size.x;
					if (me.x < ll + 12.0) steer(ll + 25.0);
					else if (me.x > lr - 12.0) steer(lr - 25.0);
					else steer(clampf(opp.x, ll + 25.0, lr - 25.0));
					return i;
				}
			}
			return null;
		}

		// Rival más abajo y yo en una plataforma: bajar (atravesarla o caer por el borde)
		if (h < -70.0 && me.on_ground) {
			const idx = BotAI._platform_under(me);
			if (idx > 0) {
				if (dist <= 55.0) {
					if (Math.random() < react) {
						me.bot_drop_t = 1;
						i.down = true;
					}
				} else {
					steer(opp.x);
				}
				return i;
			}
		}
		return null;
	}

	// ---------- NOAH: colocar y detonar el ancla ----------
	// `me.bot_anchor` lo rellena main.js con el ancla propia (o null).
	// El ancla explota hacia el lado contrario a NOAH, así que NOAH debe quedar
	// con el ancla entre él y el rival, a menos de ~100 px de ella, y pulsar abajo + patada.
	static _noah_anchor(me, opp, difficulty) {
		const St = Fighter.St;
		if (!me.on_ground || (me.state !== St.IDLE && me.state !== St.WALK && me.state !== St.CROUCH)) return null;
		if (!opp.can_be_hit()) return null;
		const i = {
			left: false, right: false, up: false, down: false,
			jump: false, punch: false, kick: false, ultimate: false, grab: false,
		};
		const react = difficulty === BotAI.Difficulty.FACIL ? 0.25 : (difficulty === BotAI.Difficulty.MEDIO ? 0.6 : 1.0);
		const toward = opp.x > me.x ? "right" : "left";
		const dist = Math.abs(opp.x - me.x);
		if ((me.bot_noah_cd | 0) > 0) me.bot_noah_cd -= 1;
		const an = me.bot_anchor;

		if (an) {
			// Ancla ya en marcha (mecha encendida): dejarla explotar
			if (an.fuse >= 0) return null;
			const odx = opp.x - an.x;
			// Rival lejos del ancla o pegado a NOAH: IA normal
			if (Math.abs(odx) > 260.0 || dist < 70.0) return null;
			const side = odx >= 0.0 ? 1 : -1;           // lado del rival respecto al ancla
			const mdx = me.x - an.x;
			const right_side = mdx * side < 0.0;         // NOAH al lado contrario del rival
			const near = Math.abs(mdx) <= 85.0 && Math.abs(me.y - an.y) < 60.0;
			const oy = (opp.y - 45.0 * opp.body_scale()) - (an.y - 28.0);
			const od = Math.hypot(odx, oy);
			if (right_side && near && od <= 115.0 && Math.abs(mdx) > 8.0) {
				if ((me.bot_noah_cd | 0) <= 0 && Math.random() < react) {
					i.down = true;
					i.kick = true;
					me.bot_noah_cd = 24;
					return i;
				}
				return i; // esperar el momento con el rival ya en rango
			}
			// Colocarse al lado contrario del rival, a ~55 px del ancla
			const tx = an.x - side * 55.0;
			if (Math.abs(tx - me.x) > 10.0) i[tx > me.x ? "right" : "left"] = true;
			return i;
		}

		// Sin ancla: colocarla delante de NOAH (queda entre él y el rival)
		if ((me.bot_noah_cd | 0) > 0) return null;
		if (dist < 110.0 || dist > 340.0 || Math.abs(opp.y - me.y) > 120.0) return null;
		const chance = difficulty === BotAI.Difficulty.FACIL ? 0.01 : (difficulty === BotAI.Difficulty.MEDIO ? 0.04 : 0.12);
		if (Math.random() >= chance) return null;
		const facing_dir = opp.x > me.x ? 1 : -1;
		if (me.facing !== facing_dir) {
			i[toward] = true; // girarse hacia el rival primero
			return i;
		}
		const x = me.x + me.facing * 70.0;
		const ok = (me.platforms || []).some((r) => Math.abs(r.position.y - me.y) < 2.0 && x >= r.position.x && x <= r.end.x);
		me.bot_noah_cd = ok ? 24 : 30;
		if (!ok) return null;
		i[toward] = true;
		i.kick = true; // patada normal en el suelo: coloca el ancla
		return i;
	}

	static decide_input(me, opp, difficulty = BotAI.Difficulty.MEDIO) {
		const i = {
			left: false, right: false, up: false, down: false,
			jump: false, punch: false, kick: false, ultimate: false, grab: false,
		};

		const dist = Math.abs(opp.x - me.x);
		const dy = opp.y - me.y;
		const toward = opp.x > me.x ? "right" : "left";
		const away = opp.x > me.x ? "left" : "right";
		let fresh = false;

		const { stage_l, stage_r, stage_y, center_x } = BotAI._stage_bounds(me);
		const offstage_deep = me.y > stage_y + 10.0;
		const no_floor = !me.on_ground && !BotAI._has_floor_below(me);

		if (!me.on_ground && (offstage_deep || no_floor)) {
			const target_ledge_x = me.x < center_x ? (stage_l + 70.0) : (stage_r - 70.0);
			const steer_dir = me.x < target_ledge_x ? "right" : "left";
			i[steer_dir] = true;

			if (me.is_madeline() && me.dash_charges > 0 && (me.jumps_left === 0 || me.y > stage_y - 30.0 || offstage_deep) && me.state !== Fighter.St.KICK) {
				i.kick = true;
				i.up = true;
				return i;
			}

			switch (difficulty) {
				case BotAI.Difficulty.FACIL:
					if (me.vy > 1.2 && me.jumps_left > 0 && Math.random() < 0.65) {
						i.jump = true;
						i.up = true;
					} else if (me.jumps_left === 0 && !me.air_attacked && me.vy > 0.5 && Math.random() < 0.5) {
						i.kick = true;
						i.up = true;
					}
					break;
				case BotAI.Difficulty.MEDIO:
					if (me.vy > 0.3 && me.jumps_left > 0) {
						i.jump = true;
						i.up = true;
					} else if (me.jumps_left === 0 && !me.air_attacked && me.vy > 0.0) {
						i.kick = true;
						i.up = true;
					}
					break;
				case BotAI.Difficulty.DIFICIL:
					if ((me.y > stage_y - 60.0 || Math.abs(me.x - target_ledge_x) > 120.0) && me.jumps_left > 0) {
						if (me.vy > -2.0) {
							i.jump = true;
							i.up = true;
						}
					} else if (!me.air_attacked && (me.jumps_left === 0 || me.y > stage_y - 10.0)) {
						i.kick = true;
						i.up = true;
					}
					if (dist < 85.0 && !me.air_attacked) {
						i.kick = true;
						if (dy < -10.0) i.up = true;
					}
					break;
			}
			return i;
		}

		if (me.state === Fighter.St.HOLD) {
			if (me.is_madeline() && me.dash_charges > 0 && (me.jumps_left === 0 || me.y > 570.0 || offstage_deep) && me.state !== Fighter.St.KICK) {
				i.kick = true;
				i.up = true;
				return i;
			}

			switch (difficulty) {
				case BotAI.Difficulty.FACIL:
					if (me.frame >= 30) i[toward] = true;
					break;
				case BotAI.Difficulty.MEDIO:
					if (me.frame < 18) {
						i.punch = (me.frame % 8) === 0;
					} else if (opp.damage_percent > 100.0) {
						i.up = true;
					} else {
						i[toward] = true;
					}
					break;
				case BotAI.Difficulty.DIFICIL: {
					const max_pummels_time = opp.damage_percent > 60.0 ? 32 : 16;
					if (me.frame < max_pummels_time) {
						i.punch = (me.frame % 6) === 0;
					} else if (opp.damage_percent > 105.0) {
						i.up = true;
					} else {
						const throw_to_edge = me.x < center_x ? "left" : "right";
						i[throw_to_edge] = true;
					}
					break;
				}
			}
			return i;
		}

		if (me.state === Fighter.St.GRABBED) {
			const mash_speed = difficulty === BotAI.Difficulty.FACIL ? 10 : (difficulty === BotAI.Difficulty.MEDIO ? 6 : 3);
			i.punch = (me.frame % mash_speed) === 0;
			i.jump = ((me.frame + 2) % mash_speed) === 0;
			return i;
		}

		const nav = BotAI._nav(me, opp, difficulty);
		if (nav) return nav;

		if (me.char_name.toUpperCase() === "NOAH") {
			const noah = BotAI._noah_anchor(me, opp, difficulty);
			if (noah) return noah;
		}

		me.bot_timer -= 1;
		if (me.bot_timer <= 0) {
			fresh = true;
			if (me.is_madeline() && me.dash_charges > 0 && (me.jumps_left === 0 || me.y > 570.0 || offstage_deep) && me.state !== Fighter.St.KICK) {
				i.kick = true;
				i.up = true;
				return i;
			}

			switch (difficulty) {
				case BotAI.Difficulty.FACIL: {
					me.bot_timer = randiRange(26, 44);
					const r = Math.random();
					if (dist > 170.0) {
						if (r < 0.4) me.bot_action = "approach";
						else if (r < 0.65) me.bot_action = "jump_approach";
						else if (r < 0.85) me.bot_action = "idle";
						else me.bot_action = "retreat";
					} else if (dist > 85.0) {
						if (r < 0.4) me.bot_action = "approach";
						else if (r < 0.65) me.bot_action = "kick";
						else if (r < 0.85) me.bot_action = "punch";
						else me.bot_action = "idle";
					} else {
						if (r < 0.35) me.bot_action = "punch";
						else if (r < 0.65) me.bot_action = "kick";
						else if (r < 0.8) me.bot_action = "grab";
						else me.bot_action = "retreat";
					}
					if (me.ult_ready() && r < 0.3 && dist < 220.0) {
						me.bot_action = "ultimate";
					}
					break;
				}

				case BotAI.Difficulty.MEDIO: {
					me.bot_timer = randiRange(12, 20);
					const r = Math.random();
					if (dist > 160.0) {
						if (me.ult_ready() && r < 0.6) me.bot_action = "ultimate";
						else if (r < 0.45) me.bot_action = "approach";
						else if (r < 0.75) me.bot_action = "jump_kick";
						else if (r < 0.9) me.bot_action = "double_jump_approach";
						else me.bot_action = "retreat";
					} else if (dist > 78.0) {
						if (r < 0.35) me.bot_action = "kick";
						else if (r < 0.55) me.bot_action = "down_kick";
						else if (r < 0.75) me.bot_action = "jump_kick";
						else if (r < 0.9) me.bot_action = "approach";
						else me.bot_action = "up_kick";
					} else {
						if (dy > 25.0) {
							me.bot_action = r < 0.55 ? "down_kick" : "down_punch";
						} else if (dy < -25.0) {
							me.bot_action = r < 0.55 ? "up_kick" : "up_punch";
						} else {
							if (r < 0.28) me.bot_action = "punch";
							else if (r < 0.52) me.bot_action = "kick";
							else if (r < 0.7) me.bot_action = "down_kick";
							else if (r < 0.85) me.bot_action = "grab";
							else me.bot_action = "retreat";
						}
					}
					if (me.ult_ready() && r < 0.5) {
						me.bot_action = "ultimate";
					}
					break;
				}

				case BotAI.Difficulty.DIFICIL: {
					me.bot_timer = randiRange(4, 9);
					const r = Math.random();

					if (opp.is_invulnerable()) {
						me.bot_action = dist < 120.0 ? "retreat" : "idle";
						return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
					}

					const upperMe = me.char_name.toUpperCase();
					if (me.ult_ready() && opp.can_be_hit() && (dist < 260.0 || upperMe === "FRAGA" || upperMe === "DEDIN" || upperMe === "PRIETO" || upperMe === "MADELINE" || upperMe === "YOSERYAGO")) {
						me.bot_action = "ultimate";
						return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
					}

					if (opp.is_down() || opp.stun > 0) {
						if ((upperMe === "PRIETO" || upperMe === "YELLOW") && dist > 90.0) {
							me.bot_action = "charge_kick";
						} else if (dist < 80.0) {
							me.bot_action = r < 0.6 ? "down_kick" : "grab";
						} else {
							me.bot_action = "approach";
						}
						return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
					}

					if (dy < -110.0 && me.on_ground) {
						me.bot_action = r < 0.6 ? "jump_kick" : "double_jump_approach";
						return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
					}

					if (dy < -30.0 && dist < 85.0) {
						me.bot_action = r < 0.65 ? "up_kick" : "up_punch";
						return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
					}

					const moveset_m = me.moves;
					const k_reach = Number(moveset_m.kick?.stand?.reach ?? 85.0);
					const p_reach = Number(moveset_m.punch?.stand?.reach ?? 62.0);

					if (dist > k_reach + 80.0) {
						if (r < 0.4) me.bot_action = "approach";
						else if (r < 0.7) me.bot_action = "jump_kick";
						else if (r < 0.9) me.bot_action = "double_jump_approach";
						else me.bot_action = "approach";
					} else if (dist > p_reach + 15.0) {
						if (opp.is_attack_state() && r < 0.35) me.bot_action = "retreat";
						else if (r < 0.45) me.bot_action = "kick";
						else if (r < 0.7) me.bot_action = "down_kick";
						else if (r < 0.88) me.bot_action = "jump_kick";
						else me.bot_action = "approach";
					} else {
						if (opp.crouching()) {
							me.bot_action = r < 0.45 ? "grab" : "down_kick";
						} else if (opp.is_attack_state() && r < 0.3) {
							me.bot_action = "retreat";
						} else if (r < 0.3) {
							me.bot_action = "punch";
						} else if (r < 0.55) {
							me.bot_action = "down_kick";
						} else if (r < 0.8) {
							me.bot_action = "grab";
						} else {
							me.bot_action = "up_kick";
						}
					}
					break;
				}
			}
		}

		return BotAI._execute_action(me, opp, i, fresh, toward, away, dy);
	}

	static _execute_action(me, _opp, i, fresh, toward, away, dy) {
		switch (me.bot_action) {
			case "approach":
				i[toward] = true;
				break;
			case "retreat":
				i[away] = true;
				break;
			case "idle":
				break;
			case "double_jump_approach":
				i.jump = true;
				i.up = true;
				i[toward] = true;
				break;
			case "jump_approach":
				if (me.on_ground) {
					i.jump = true;
					i.up = true;
				}
				i[toward] = true;
				break;
			case "jump_kick":
				if (me.on_ground) {
					i.jump = true;
					i.up = true;
					i[toward] = true;
				} else if ((!me.air_attacked || (me.is_madeline() && me.dash_charges > 0)) && !me.on_ground) {
					i.kick = true;
					if (dy < -20.0) i.up = true;
					else if (dy > 20.0) i.down = true;
					else i[toward] = true;
				}
				break;
			case "jump_punch":
				if (me.on_ground) {
					i.jump = true;
					i.up = true;
					i[toward] = true;
				} else if ((!me.air_attacked || (me.is_madeline() && me.dash_charges > 0)) && !me.on_ground) {
					i.punch = true;
					if (dy < -20.0) i.up = true;
					else if (dy > 20.0) i.down = true;
				}
				break;
			case "punch":
				i[toward] = true;
				if (fresh) i.punch = true;
				break;
			case "kick":
				i[toward] = true;
				if (fresh) i.kick = true;
				break;
			case "up_punch":
				i.up = true;
				if (fresh) i.punch = true;
				break;
			case "up_kick":
				i.up = true;
				if (fresh) i.kick = true;
				break;
			case "down_punch":
				i.down = true;
				if (fresh) i.punch = true;
				break;
			case "down_kick":
				i.down = true;
				if (fresh) i.kick = true;
				break;
			case "grab":
				if (fresh) {
					i.grab = true;
					i.punch = true;
				}
				break;
			case "charge_kick":
				i.kick = true;
				break;
			case "ultimate":
				if (fresh) i.ultimate = true;
				break;
		}
		return i;
	}
}

import { isValidIntString } from "./core.js";
import { TRAINING_OPTIONS } from "./training.js?v=0.13.12";
import { Fighter } from "./fighter.js?v=0.13.12";
import { ACTION_LABELS, ACTION_ORDER } from "./input_manager.js";
import { NetworkManager } from "./network_manager.js";
import { APP_VERSION, APP_VERSION_LABEL } from "./version.js?v=0.13.12";

function esc(str) {
	return String(str ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

function pujuSvgUrl() {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><radialGradient id="g" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#f72585"/><stop offset="65%" stop-color="#b5179e"/><stop offset="100%" stop-color="#480ca8"/></radialGradient></defs><circle cx="60" cy="60" r="46" fill="url(#g)" stroke="#f0d49d" stroke-width="4"/><circle cx="60" cy="60" r="34" fill="#0b1b25"/><circle cx="60" cy="60" r="24" fill="url(#g)"/><circle cx="52" cy="54" r="4" fill="#fff8e8"/><circle cx="68" cy="54" r="4" fill="#fff8e8"/></svg>`;
	return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PUJU_URL = pujuSvgUrl();

export class UIManager {
	constructor(app, uiRoot) {
		this.app = app;
		this.uiRoot = uiRoot;
		this._menuKey = "";
		this._dialogKey = "";
		this._resultKey = "";
		this._roundKey = "";
		this._hudInit = false;

		this._buildContainers();
	}

	_buildContainers() {
		this.frontMenu = document.createElement("section");
		this.frontMenu.className = "ac-front-menu";
		this.frontMenu.setAttribute("aria-label", "Menú principal");
		this.frontMenu.hidden = true;

		this.combatHud = document.createElement("div");
		this.combatHud.className = "ac-combat-hud";
		this.combatHud.hidden = true;
		this.combatHud.innerHTML = `
			<header class="ac-combat-header">
				<section class="ac-hud-fighter ac-hud-p1" aria-label="Estado Jugador 1">
					<div class="ac-portrait-frame">
						<img id="ac-p1-portrait" src="" alt="P1" />
						<b class="ac-player-tag" id="ac-p1-tag">P1</b>
					</div>
					<div class="ac-hud-fields">
						<div class="ac-name-row">
							<h2 id="ac-p1-name">FRAGA</h2>
							<span class="ac-damage-pct" id="ac-p1-dmg">0%</span>
						</div>
						<div class="ac-ult-frame">
							<div class="ac-ult-track"><div class="ac-ult-fill" id="ac-p1-ult-fill"></div></div>
						</div>
						<div class="ac-bar-caption">
							<div class="ac-stocks" id="ac-p1-stocks"></div>
							<span class="ac-ult-status" id="ac-p1-ult-txt">ULTI 0%</span>
						</div>
					</div>
				</section>
				<section class="ac-match-center" aria-label="Información del combate">
					<div class="ac-mode-kicker" id="ac-mode-kicker">VS CPU</div>
					<div class="ac-match-clock" id="ac-match-clock">5:00</div>
					<div class="ac-match-rule"><i></i><span>3 STOCKS</span><i></i></div>
					<nav class="ac-match-actions" aria-label="Acciones de combate">
						<button type="button" data-hud-act="options" title="Opciones (Tab)" aria-label="Opciones">
							<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
								<path d="m9 3-1 3-3 1-2 5 2 5 3 1 1 3h6l1-3 3-1 2-5-2-5-3-1-1-3Z"/>
								<circle cx="12" cy="12" r="3"/>
							</svg>
						</button>
						<button type="button" data-hud-act="pause" title="Pausa (Esc / O)" aria-label="Pausa">Ⅱ</button>
					</nav>
				</section>
				<section class="ac-hud-fighter ac-hud-p2" aria-label="Estado Jugador 2">
					<div class="ac-hud-fields">
						<div class="ac-name-row">
							<h2 id="ac-p2-name">ALBA</h2>
							<span class="ac-damage-pct" id="ac-p2-dmg">0%</span>
						</div>
						<div class="ac-ult-frame">
							<div class="ac-ult-track"><div class="ac-ult-fill" id="ac-p2-ult-fill"></div></div>
						</div>
						<div class="ac-bar-caption">
							<div class="ac-stocks" id="ac-p2-stocks"></div>
							<span class="ac-ult-status" id="ac-p2-ult-txt">ULTI 0%</span>
						</div>
					</div>
					<div class="ac-portrait-frame">
						<img id="ac-p2-portrait" src="" alt="P2" />
						<b class="ac-player-tag" id="ac-p2-tag">CPU</b>
					</div>
				</section>
			</header>
			<section class="ac-round-call" id="ac-round-call" hidden aria-live="polite">
				<small id="ac-round-sub">PREPÁRATE</small>
				<strong id="ac-round-main">READY</strong>
			</section>
			<footer class="ac-bottom-hud" id="ac-bottom-hud">
				<div class="ac-stage-sign">
					<span id="ac-stage-name">AVILÉS</span>
					<small id="ac-stage-sub">ESCENARIO</small>
				</div>
				<div class="ac-move-hint" id="ac-move-hint" hidden></div>
			</footer>
			<section class="ac-result-overlay" id="ac-result-overlay" hidden aria-label="Resultado del combate"></section>
		`;

		this.dialogBackdrop = document.createElement("div");
		this.dialogBackdrop.className = "ac-dialog-backdrop";
		this.dialogBackdrop.hidden = true;

		this.rebindModal = document.createElement("div");
		this.rebindModal.className = "ac-rebind-modal";
		this.rebindModal.hidden = true;

		this.uiRoot.appendChild(this.frontMenu);
		this.uiRoot.appendChild(this.combatHud);
		this.uiRoot.appendChild(this.dialogBackdrop);
		this.uiRoot.appendChild(this.rebindModal);

		this._hudEls = {
			p1Portrait: this.combatHud.querySelector("#ac-p1-portrait"),
			p1Tag: this.combatHud.querySelector("#ac-p1-tag"),
			p1Name: this.combatHud.querySelector("#ac-p1-name"),
			p1Dmg: this.combatHud.querySelector("#ac-p1-dmg"),
			p1UltFill: this.combatHud.querySelector("#ac-p1-ult-fill"),
			p1Stocks: this.combatHud.querySelector("#ac-p1-stocks"),
			p1UltTxt: this.combatHud.querySelector("#ac-p1-ult-txt"),
			p2Portrait: this.combatHud.querySelector("#ac-p2-portrait"),
			p2Tag: this.combatHud.querySelector("#ac-p2-tag"),
			p2Name: this.combatHud.querySelector("#ac-p2-name"),
			p2Dmg: this.combatHud.querySelector("#ac-p2-dmg"),
			p2UltFill: this.combatHud.querySelector("#ac-p2-ult-fill"),
			p2Stocks: this.combatHud.querySelector("#ac-p2-stocks"),
			p2UltTxt: this.combatHud.querySelector("#ac-p2-ult-txt"),
			modeKicker: this.combatHud.querySelector("#ac-mode-kicker"),
			clock: this.combatHud.querySelector("#ac-match-clock"),
			roundCall: this.combatHud.querySelector("#ac-round-call"),
			roundSub: this.combatHud.querySelector("#ac-round-sub"),
			roundMain: this.combatHud.querySelector("#ac-round-main"),
			bottomHud: this.combatHud.querySelector("#ac-bottom-hud"),
			stageName: this.combatHud.querySelector("#ac-stage-name"),
			stageSub: this.combatHud.querySelector("#ac-stage-sub"),
			moveHint: this.combatHud.querySelector("#ac-move-hint"),
			resultOverlay: this.combatHud.querySelector("#ac-result-overlay"),
		};

		this.combatHud.querySelectorAll("[data-hud-act]").forEach((btn) => {
			btn.addEventListener("mousedown", (e) => e.preventDefault());
			btn.addEventListener("click", () => {
				this.app.audio.unlock();
				const act = btn.dataset.hudAct;
				if (act === "pause") {
					this.app._on_menu_button();
				} else if (act === "options") {
					this.app.previous_page = this.app.page;
					this.app.page = this.app.Page.OPTIONS;
					this.app.opt_tab = 0;
					this.app.opt_row = 0;
					if (this.app.duel_3d) this.app.duel_3d.paused = true;
					this.app._play_sfx(["menu_select"]);
				}
			});
		});
	}

	_portraitUrl(c_name) {
		if (isValidIntString(c_name)) return null;
		const key = String(c_name || "").toUpperCase();
		if (key === "PUJU") return PUJU_URL;
		return this.app.renderer.getPortraitUrl(key);
	}

	// Retrato del menú de selección; el HUD de combate usa el mismo.
	_selectPortraitUrl(c_name) {
		const key = String(c_name || "").toUpperCase();
		if (key === "MADELINE" || key === "YOSERYAGO" || key === "HOLLOWKNIGHT") {
			return `sprites/${key.toLowerCase()}/${key.toLowerCase()}_select.png?v=${APP_VERSION}`;
		}
		return this._portraitUrl(c_name);
	}

	_isPixelSelectChar(c_name) {
		return String(c_name || "").toUpperCase() !== "MADELINE" && this._isPixelChar(c_name);
	}

	_isPixelChar(c_name) {
		return String(c_name || "").toUpperCase() === "MADELINE";
	}

	_madelineCacheTag() {
		const url = this._portraitUrl("MADELINE");
		return url && url.startsWith("data:") ? "1" : "0";
	}

	sync() {
		const a = this.app;
		const P = a.Page;
		const madTag = this._madelineCacheTag();

		const showFront =
			a.page === P.MODE ||
			a.page === P.SELECT ||
			a.page === P.STAGE_SELECT ||
			a.page === P.ONLINE_UI ||
			(a.page === P.OPTIONS && a.previous_page !== P.PAUSE && a.previous_page !== P.FIGHT);

		if (showFront) {
			this.frontMenu.hidden = false;
			const menuPage = a.page === P.ONLINE_UI
				? P.MODE
				: (a.page === P.OPTIONS ? a.previous_page : a.page);
			const key = [
				menuPage,
				a.mode_idx,
				a.p1_idx,
				a.p2_idx,
				a.p1_locked ? 1 : 0,
				a.p2_locked ? 1 : 0,
				a.stage_idx,
				a.cpu_difficulty,
				a.vs_bot ? 1 : 0,
				NetworkManager.is_online ? 1 : 0,
				NetworkManager.is_host ? 1 : 0,
				madTag,
			].join("|");

			if (key !== this._menuKey) {
				this._menuKey = key;
				this._renderFrontMenu(menuPage);
			}
		} else {
			this.frontMenu.hidden = true;
			this._menuKey = "";
		}

		const inFightContext =
			a.page === P.FIGHT ||
			a.page === P.PAUSE ||
			(a.page === P.OPTIONS && (a.previous_page === P.PAUSE || a.previous_page === P.FIGHT));

		const inScene =
			a.duel_3d != null ||
			Object.keys(a.carnaval || {}).length > 0 ||
			Object.keys(a.undertale || {}).length > 0;

		if (inFightContext && a.p1 && a.p2 && !inScene) {
			this.combatHud.hidden = false;
			this._syncCombatHud(madTag);
		} else {
			this.combatHud.hidden = true;
			this._resultKey = "";
			this._roundKey = "";
		}

		const showDialog = a.page === P.PAUSE || a.page === P.OPTIONS;
		if (showDialog) {
			this.dialogBackdrop.hidden = false;
			const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
			const dKey = [
				a.page,
				a.pause_idx,
				a.opt_tab,
				a.opt_row,
				a.music_muted ? 1 : 0,
				a.debug_boxes ? 1 : 0,
				a.cpu_difficulty,
				isFs ? 1 : 0,
				NetworkManager.is_online ? 1 : 0,
				a.rebind_target ? `${a.rebind_target.player}:${a.rebind_target.device}:${a.rebind_target.action}` : "",
				JSON.stringify(a.p1_keys),
				JSON.stringify(a.p2_keys),
				JSON.stringify(a.p1_pad),
				JSON.stringify(a.p2_pad),
			].join("|");

			if (dKey !== this._dialogKey) {
				this._dialogKey = dKey;
				if (a.page === P.PAUSE) this._renderPauseDialog();
				else this._renderOptionsDialog(isFs);
			}
		} else {
			this.dialogBackdrop.hidden = true;
			this._dialogKey = "";
		}

		if (a.page === P.OPTIONS && a.rebind_target != null) {
			this.rebindModal.hidden = false;
			const actLabel = ACTION_LABELS[a.rebind_target.action] || a.rebind_target.action;
			const devLabel = a.rebind_target.device === "keys" ? "tecla" : "botón del mando";
			this.rebindModal.innerHTML = `
				<div class="ac-dialog">
					<div class="ac-dialog-kicker">ASIGNAR NUEVO CONTROL</div>
					<h2>JUGADOR ${a.rebind_target.player} · ${esc(actLabel.toUpperCase())}</h2>
					<p>Pulsa la nueva ${devLabel}...<br>Pulsa <b>ESC</b> o <b>START / SELECT</b> para cancelar.</p>
					<button type="button" class="ac-result-secondary" data-rebind-cancel="1">CANCELAR</button>
				</div>
			`;
			const cancelBtn = this.rebindModal.querySelector("[data-rebind-cancel]");
			cancelBtn.addEventListener("mousedown", (e) => e.preventDefault());
			cancelBtn.addEventListener("click", () => {
				a.rebind_target = null;
				a._play_sfx(["menu_back"]);
			});
		} else {
			this.rebindModal.hidden = true;
		}
	}

	_preventFocus(container) {
		container.querySelectorAll("button").forEach((btn) => {
			btn.addEventListener("mousedown", (e) => e.preventDefault());
		});
	}

	_renderFrontMenu(menuPage) {
		const a = this.app;
		const P = a.Page;

		if (menuPage === P.MODE) {
			const heroUrl = this._portraitUrl("FRAGA") || "";
			const opts = [
				{ idx: "01", title: "1 JUGADOR (VS CPU)", sub: "Elige tu rival. Domina el escenario." },
				{ idx: "02", title: "2 JUGADORES (LOCAL)", sub: "Combate local en el mismo dispositivo." },
				{ idx: "03", title: "MULTIJUGADOR ONLINE", sub: "Crea una sala o únete con código." },
				{ idx: "04", title: "ENTRENAMIENTO", sub: "Practica sin tiempo ni vidas." },
				{ idx: "05", title: "OPCIONES Y CONTROLES", sub: "Teclado, mando, audio y dificultad." },
				{ idx: "06", title: "SALIR DEL JUEGO", sub: "Cerrar ventana del navegador." },
			];

			this.frontMenu.innerHTML = `
				<div class="ac-home-art"></div>
				<div class="ac-menu-grain"></div>
				<div class="ac-home-hero">
					<div class="ac-home-hero-glow"></div>
					${heroUrl ? `<img src="${esc(heroUrl)}" alt="Fraga">` : ""}
				</div>
				<header class="ac-home-top">
					<span class="ac-eyebrow">SUPER CANGREJOS BROS WEB</span>
					<span class="ac-build-tag">${esc(APP_VERSION_LABEL.toUpperCase())}</span>
				</header>
				<div class="ac-home-content">
					<div class="ac-home-title">
						<span>EDICIÓN ARCADE · ASTURIAS</span>
						<h1>SUPER<br>CANGREJOS<br><em>BROS</em><i>✦</i></h1>
						<p>Dos luchadores. Un escenario flotante.</p>
					</div>
					<nav class="ac-home-nav" aria-label="Menú principal">
						${opts.map((o, i) => `
							<button type="button" data-mode="${i}" class="${i === a.mode_idx ? "is-selected" : ""}">
								<span class="ac-nav-idx">${o.idx}</span>
								<span>${esc(o.title)}<small>${esc(o.sub)}</small></span>
								<b>↗</b>
							</button>
						`).join("")}
					</nav>
				</div>
				<div class="ac-home-caption">
					<span>LOCAL</span><i>VS</i><span>ONLINE</span>
					<small>TECLADO · MANDO · TÁCTIL</small>
				</div>
				<footer class="ac-home-footer">
					<span>[W / S / ↑ / ↓] MOVERSE &nbsp; [ENTER / ESPACIO] ELEGIR &nbsp; [M] MÚSICA</span>
					<span>LISTO PARA COMBATIR · v${esc(APP_VERSION)}</span>
				</footer>
			`;
			this._preventFocus(this.frontMenu);
			this.frontMenu.querySelectorAll("[data-mode]").forEach((btn) => {
				const idx = Number(btn.dataset.mode);
				btn.addEventListener("pointerenter", () => {
					if (a.mode_idx !== idx) {
						a.mode_idx = idx;
						a._play_sfx(["menu_move"]);
					}
				});
				btn.addEventListener("click", () => {
					a.audio.unlock();
					a.mode_idx = idx;
					a._on_confirm(1);
				});
			});
			return;
		}

		if (menuPage === P.SELECT) {
			const isOnline = NetworkManager.is_online;
			const isHost = NetworkManager.is_host;
			const modeSub = isOnline ? "MULTIJUGADOR ONLINE" : a.training ? "ENTRENAMIENTO" : (a.vs_bot ? "1 JUGADOR VS CPU" : "2 JUGADORES LOCAL");
			const p2Tag = isOnline ? (a.p2_locked ? "P2 ONLINE ★ LISTO" : "P2 ONLINE") : (a.vs_bot ? "CPU / RIVAL" : (a.p2_locked ? "P2 ★ LISTO" : "P2 / RIVAL"));
			const p1Tag = a.p1_locked ? "P1 ★ LISTO" : "P1 / TU LUCHADOR";

			const renderPlinth = (idx, isEnemy, locked, tag) => {
				const c = a.chars[idx];
				const cName = c.name;
				const isPh = isValidIntString(cName);
				const stats = Fighter.get_display_stats(cName);
				const artUrl = this._selectPortraitUrl(cName);
				const isPixel = this._isPixelSelectChar(cName);
				const dispName = isPh ? `RANURA ${cName}` : Fighter.display_name(cName);
				return `
					<div class="ac-plinth ${isEnemy ? "enemy" : ""} ${locked ? "is-locked" : ""}">
						<div class="ac-plinth-light"></div>
						<span class="ac-side-tag">${esc(tag)}</span>
						${artUrl
							? `<img class="ac-selection-art ${isPixel ? "is-pixel" : ""}" src="${esc(artUrl)}" alt="${esc(dispName)}">`
							: `<div class="ac-selection-art-fallback">${esc(cName)}</div>`}
						<div class="ac-fighter-copy">
							<span>${esc(stats.role)}</span>
							<h2>${esc(dispName)}</h2>
							<small>${esc(stats.desc)}</small>
							<div class="ac-stats-mini">
								<div class="ac-stat-row"><span>PESO</span><div class="ac-stat-track"><div class="ac-stat-fill" style="width:${stats.weight_pips * 10}%"></div></div><span>${stats.weight.toFixed(2)}</span></div>
								<div class="ac-stat-row"><span>VELOCIDAD</span><div class="ac-stat-track"><div class="ac-stat-fill" style="width:${stats.spd_pips * 10}%"></div></div><span>${stats.spd.toFixed(1)}</span></div>
								<div class="ac-stat-row"><span>ALCANCE</span><div class="ac-stat-track"><div class="ac-stat-fill" style="width:${stats.reach_pips * 10}%"></div></div><span>${Math.round(stats.reach)}px</span></div>
								<div class="ac-stat-row"><span>SALTO</span><div class="ac-stat-track"><div class="ac-stat-fill" style="width:${stats.jump_pips * 10}%"></div></div><span>${stats.jump.toFixed(0)}</span></div>
								<div class="ac-stat-row"><span>FUERZA</span><div class="ac-stat-track"><div class="ac-stat-fill" style="width:${stats.power_pips * 10}%"></div></div><span>${stats.power} dmg</span></div>
							</div>
						</div>
					</div>
				`;
			};

			let rosterCaption = "JUGADOR 1";
			if (isOnline) rosterCaption = isHost ? "HOST (P1)" : "CLIENTE (P2)";
			else if (a.p1_locked && !a.vs_bot) rosterCaption = "JUGADOR 2";

			let confirmLabel = "FIJAR LUCHADOR";
			let confirmReady = false;
			if (isOnline) {
				if (isHost) {
					confirmLabel = a.p1_locked ? "P1 LISTO · DESBLOQUEAR" : "FIJAR P1";
					confirmReady = a.p1_locked;
				} else {
					confirmLabel = a.p2_locked ? "P2 LISTO · DESBLOQUEAR" : "FIJAR P2";
					confirmReady = a.p2_locked;
				}
			} else if (!a.vs_bot) {
				confirmLabel = !a.p1_locked ? "FIJAR JUGADOR 1" : "FIJAR JUGADOR 2";
				confirmReady = a.p1_locked && a.p2_locked;
			}

			const step1Cls = !a.p1_locked ? "current" : "done";
			const step2Cls = a.vs_bot ? (a.p1_locked ? "done" : "") : (a.p1_locked && !a.p2_locked ? "current" : (a.p2_locked ? "done" : ""));

			this.frontMenu.innerHTML = `
				<div class="ac-selection-backdrop"></div>
				<header class="ac-select-header">
					<button type="button" class="ac-menu-back" data-cmd="back" aria-label="Volver">← <span>ATRÁS</span></button>
					<div>
						<span class="ac-eyebrow">${esc(modeSub)}</span>
						<h1>ELIGE TU LUCHADOR</h1>
					</div>
					<span class="ac-wordmark">CANGREJOS<span>BROS</span><i>✦</i></span>
				</header>
				<div class="ac-steps">
					<span class="${step1Cls}">01 <b>JUGADOR 1</b></span>
					<i></i>
					<span class="${step2Cls}">02 <b>${a.vs_bot && !isOnline ? "CPU" : "JUGADOR 2"}</b></span>
					<i></i>
					<span>03 <b>ESCENARIO</b></span>
				</div>
				<div class="ac-select-stage">
					<div class="ac-plinth-wrap">${renderPlinth(a.p1_idx, false, a.p1_locked, p1Tag)}</div>
					<div class="ac-roster-center">
						<div class="ac-roster-caption">
							<strong>${esc(rosterCaption)}</strong>
							<span>${a._real_count()} LUCHADORES · ${a.chars.length - a._real_count()} RANURAS</span>
						</div>
						<div class="ac-roster-grid" role="group" aria-label="Plantel de luchadores">
							${a.chars.map((c, i) => {
								const isPh = isValidIntString(c.name);
								const isP1 = i === a.p1_idx;
								const isP2 = i === a.p2_idx;
								const port = this._selectPortraitUrl(c.name);
								const isPixel = this._isPixelSelectChar(c.name);
								const cls = [
									"ac-roster-tile",
									isPh ? "locked" : "",
									isP1 ? "is-p1" : "",
									isP2 ? "is-p2" : "",
									isPixel ? "is-pixel" : "",
								].filter(Boolean).join(" ");
								const label = isPh ? `#${c.name}` : Fighter.display_name(c.name);
								return `
									<button type="button" class="${cls}" data-fighter="${i}" aria-label="${esc(label)}">
										${port
											? `<img src="${esc(port)}" alt="">`
											: `<div class="ac-tile-fallback">${esc(c.name)}</div>`}
										<span>${esc(label)}</span>
										<div class="ac-tile-badges">
											${isP1 ? '<b class="ac-tile-badge p1">P1</b>' : ""}
											${isP2 ? `<b class="ac-tile-badge p2">${a.vs_bot && !isOnline ? "CPU" : "P2"}</b>` : ""}
										</div>
									</button>
								`;
							}).join("")}
						</div>
						<div class="ac-roster-controls">
							${a.vs_bot && !isOnline
								? `<button type="button" class="ac-diff-cycle" data-cmd="diff">NIVEL [C]: <b>${esc(a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty])}</b></button>`
								: ""}
							<button type="button" class="ac-menu-primary ${confirmReady ? "is-ready" : ""}" data-cmd="confirm">
								<span>${esc(confirmLabel)}</span><b>→</b>
							</button>
						</div>
					</div>
					<div class="ac-plinth-wrap">${renderPlinth(a.p2_idx, true, a.p2_locked, p2Tag)}</div>
				</div>
				<footer class="ac-menu-footer">
					<span><kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd> MOVER &nbsp; <kbd>J / ESPACIO</kbd> FIJAR &nbsp; <kbd>C</kbd> CPU &nbsp; <kbd>O</kbd> OPCIONES &nbsp; <kbd>ESC</kbd> VOLVER</span>
					<span>SELECCIÓN DE PERSONAJE</span>
				</footer>
			`;

			this._preventFocus(this.frontMenu);
			this.frontMenu.querySelector('[data-cmd="back"]').addEventListener("click", () => {
				a.audio.unlock();
				a._on_cancel();
			});
			const diffBtn = this.frontMenu.querySelector('[data-cmd="diff"]');
			if (diffBtn) {
				diffBtn.addEventListener("click", () => {
					a.audio.unlock();
					a.cpu_difficulty = (a.cpu_difficulty + 1) % 3;
					a._save_settings();
					a._play_sfx(["menu_move"]);
				});
			}
			this.frontMenu.querySelector('[data-cmd="confirm"]').addEventListener("click", () => {
				a.audio.unlock();
				if (isOnline) {
					a._on_confirm(isHost ? 1 : 2);
				} else if (!a.p1_locked) {
					a._on_confirm(1);
				} else if (!a.vs_bot) {
					a._on_confirm(2);
				} else {
					a._on_confirm(1);
				}
			});
			this.frontMenu.querySelectorAll("[data-fighter]").forEach((btn) => {
				const idx = Number(btn.dataset.fighter);
				btn.addEventListener("pointerenter", () => {
					if (isOnline) {
						if (isHost && !a.p1_locked && a.p1_idx !== idx) {
							a.p1_idx = idx;
							a._play_sfx(["menu_move"]);
							a._send_menu_state();
						}
						return;
					}
					if (!a.p1_locked && a.p1_idx !== idx) {
						a.p1_idx = idx;
						a._play_sfx(["menu_move"]);
					} else if (a.p1_locked && !a.vs_bot && !a.p2_locked && a.p2_idx !== idx) {
						a.p2_idx = idx;
						a._play_sfx(["menu_move"]);
					}
				});
				btn.addEventListener("click", () => {
					a.audio.unlock();
					if (isOnline) {
						if (isHost && !a.p1_locked) {
							a.p1_idx = idx;
							a._play_sfx(["menu_move"]);
							a._on_confirm(1);
						} else if (!isHost && !a.p2_locked) {
							a._send_client_pick(idx);
						}
					} else if (!a.p1_locked) {
						a.p1_idx = idx;
						a._play_sfx(["menu_move"]);
						a._on_confirm(1);
					} else if (!a.vs_bot && !a.p2_locked) {
						a.p2_idx = idx;
						a._play_sfx(["menu_move"]);
						a._on_confirm(2);
					}
				});
			});
			return;
		}

		if (menuPage === P.STAGE_SELECT) {
			const isOnline = NetworkManager.is_online;
			const isClient = isOnline && !NetworkManager.is_host;
			const st = a.stages[a.stage_idx];
			const bgUrl = a._get_bg_url(st.image);
			const pageSize = 12;
			const totalPages = Math.max(1, Math.ceil(a.stages.length / pageSize));
			const stagePage = Math.floor(a.stage_idx / pageSize);
			const pageStart = stagePage * pageSize;
			const pageStages = a.stages.slice(pageStart, pageStart + pageSize);
			const p1c = a.chars[a.p1_idx];
			const p2c = a.chars[a.p2_idx];
			const p1Url = this._portraitUrl(p1c.name);
			const p2Url = this._portraitUrl(p2c.name);
			const p1Name = isValidIntString(p1c.name) ? `#${p1c.name}` : Fighter.display_name(p1c.name);
			const p2Name = isValidIntString(p2c.name) ? `#${p2c.name}` : Fighter.display_name(p2c.name);
			const p2Tag = isOnline ? "J2 ONLINE" : (a.vs_bot ? "CPU" : "JUGADOR 2");

			this.frontMenu.innerHTML = `
				<div class="ac-arena-bg" ${bgUrl ? `style="background-image:url('${esc(bgUrl)}')"` : ""}></div>
				<header class="ac-select-header">
					<button type="button" class="ac-menu-back" data-cmd="back" ${isClient ? "disabled" : ""} aria-label="Volver">← <span>ATRÁS</span></button>
					<div>
						<span class="ac-eyebrow">PREPARACIÓN DEL COMBATE · PÁGINA ${stagePage + 1} / ${totalPages}</span>
						<h1>ELIGE EL ESCENARIO</h1>
					</div>
					<span class="ac-wordmark">CANGREJOS<span>BROS</span><i>✦</i></span>
				</header>
				<div class="ac-arena-content">
					<div class="ac-versus-strip">
						<div>
							${p1Url ? `<img class="${this._isPixelChar(p1c.name) ? "is-pixel" : ""}" src="${esc(p1Url)}" alt="">` : ""}
							<div><span>JUGADOR 1</span><strong>${esc(p1Name)}</strong></div>
						</div>
						<b>VS</b>
						<div>
							<div><span>${esc(p2Tag)}</span><strong>${esc(p2Name)}</strong></div>
							${p2Url ? `<img class="${this._isPixelChar(p2c.name) ? "is-pixel" : ""}" src="${esc(p2Url)}" alt="">` : ""}
						</div>
					</div>
					<div class="ac-arena-window ${st.placeholder ? "is-placeholder" : ""}" ${bgUrl ? `style="background-image:url('${esc(bgUrl)}')"` : ""}>
						<span class="ac-arena-number">${String(a.stage_idx + 1).padStart(2, "0")} / ${String(a.stages.length).padStart(2, "0")}</span>
						<div class="ac-arena-schematic">
							${this._renderStageSchematicSvg(st)}
							${st.mechanic ? `<span class="ac-arena-mechanic">${esc(st.mechanic)}</span>` : ""}
						</div>
						<div class="ac-arena-copy">
							<small>${esc(st.location.toUpperCase())} · ${esc(st.sub)}</small>
							<h2>${esc(st.name)}</h2>
						</div>
						<span class="ac-arena-day">✦ ${esc(st.desc)}</span>
					</div>
					<div class="ac-arena-tiles-wrap">
						<button type="button" class="ac-arena-page-btn is-prev" data-stage-page="-1" ${isClient || stagePage <= 0 ? "disabled" : ""} aria-label="Página anterior de escenarios" title="Página anterior">‹</button>
						<div class="ac-arena-tiles" role="group" aria-label="Escenarios página ${stagePage + 1}">
							${pageStages.map((s, localIdx) => {
								const i = pageStart + localIdx;
								const sUrl = a._get_bg_url(s.image);
								const tag = this._stageTileTag(s);
								return `
									<button type="button" class="ac-arena-tile ${i === a.stage_idx ? "selected" : ""} ${s.placeholder ? "is-placeholder" : ""}" data-stage="${i}" ${isClient ? "disabled" : ""} aria-pressed="${i === a.stage_idx}">
										${sUrl ? `<img src="${esc(sUrl)}" alt="">` : `<i class="ac-arena-ph">#${i + 1}</i>`}
										${tag ? `<b class="ac-arena-tile-tag">${esc(tag)}</b>` : ""}
										<span>${esc(s.name)}</span>
									</button>
								`;
							}).join("")}
						</div>
						<button type="button" class="ac-arena-page-btn is-next ${stagePage < totalPages - 1 ? "is-highlight" : ""}" data-stage-page="1" ${isClient || stagePage >= totalPages - 1 ? "disabled" : ""} aria-label="Más escenarios" title="Más escenarios">›</button>
					</div>
					<div class="ac-match-options">
						<div>
							<span class="ac-eyebrow">${a.vs_bot && !isOnline ? 'DIFICULTAD DE LA CPU <kbd class="ac-inline-kbd">C</kbd>' : "MODO DE COMBATE"}</span>
							${a.vs_bot && !isOnline ? `
								<div class="ac-difficulty-buttons" role="group" aria-label="Dificultad CPU">
									${a.CPU_DIFFICULTY_NAMES.map((lbl, i) => `
										<button type="button" data-diff="${i}" class="${i === a.cpu_difficulty ? "selected" : ""}" aria-pressed="${i === a.cpu_difficulty}">
											<i>${"▰".repeat(i + 1)}</i>${esc(lbl)}
										</button>
									`).join("")}
								</div>
							` : `<div class="ac-match-rules" style="text-align:left;margin-top:0.4cqh"><span>${isOnline ? "SALA ONLINE · EL HOST ELIGE ESCENARIO" : "COMBATE LOCAL · 2 JUGADORES"}</span></div>`}
						</div>
						<div class="ac-match-rules">
							<b>COMBATE A 3 VIDAS (STOCKS)</b>
							<span>PORCENTAJE DE DAÑO · 5:00 MINUTOS</span>
						</div>
					</div>
					<button type="button" class="ac-menu-primary ac-start-battle" data-cmd="start" ${isClient ? "disabled" : ""}>
						<span>${isClient ? "ESPERANDO AL HOST…" : "¡LUCHAR AQUÍ!"}</span><b>↗</b>
					</button>
				</div>
				<footer class="ac-menu-footer">
					<span><kbd>W A S D</kbd> / <kbd>↑ ↓ ← →</kbd> ESCENARIO ${a.vs_bot && !isOnline ? '&nbsp; <kbd>C</kbd> DIFICULTAD CPU' : ""} &nbsp; <kbd>ENTER</kbd> COMBATIR &nbsp; <kbd>O</kbd> OPCIONES &nbsp; <kbd>ESC</kbd> VOLVER</span>
					<span>${esc(st.name)} · ${esc(st.location.toUpperCase())}</span>
				</footer>
			`;

			this._preventFocus(this.frontMenu);
			this.frontMenu.querySelector('[data-cmd="back"]').addEventListener("click", () => {
				a.audio.unlock();
				a._on_cancel();
			});
			this.frontMenu.querySelector('[data-cmd="start"]').addEventListener("click", () => {
				if (isClient) return;
				a.audio.unlock();
				a._on_confirm(1);
			});
			this.frontMenu.querySelectorAll("[data-stage]").forEach((btn) => {
				const idx = Number(btn.dataset.stage);
				btn.addEventListener("click", () => {
					if (isClient) return;
					a.audio.unlock();
					if (a.stage_idx === idx) {
						a._on_confirm(1);
					} else {
						a.stage_idx = idx;
						a._play_sfx(["menu_move"]);
						if (isOnline && NetworkManager.is_host) a._send_menu_state();
					}
				});
			});
			this.frontMenu.querySelectorAll("[data-stage-page]").forEach((btn) => {
				const delta = Number(btn.dataset.stagePage);
				btn.addEventListener("click", () => {
					if (isClient) return;
					a.audio.unlock();
					const targetPage = Math.max(0, Math.min(totalPages - 1, stagePage + delta));
					if (targetPage !== stagePage) {
						a.stage_idx = targetPage * pageSize;
						a._play_sfx(["menu_move"]);
						if (isOnline && NetworkManager.is_host) a._send_menu_state();
					}
				});
			});
			this.frontMenu.querySelectorAll("[data-diff]").forEach((btn) => {
				const d = Number(btn.dataset.diff);
				btn.addEventListener("click", () => {
					a.audio.unlock();
					a.cpu_difficulty = d;
					a._save_settings();
					a._play_sfx(["menu_move"]);
				});
			});
		}
	}

	_stageTileTag(st) {
		if (st.placeholder) return "PRONTO";
		if (st.wind) return "BRISA";
		if (st.moving && Object.keys(st.moving).length > 0) return "MÓVIL";
		const count = Math.max(0, (st.platforms?.length || 1) - 1);
		if (count === 0) return "0 PLAT";
		return `${count} PLAT`;
	}

	_renderStageSchematicSvg(st) {
		const m = st.main_stage;
		const moving = st.moving || {};
		let shapes = `<rect x="${m.position.x}" y="${m.position.y}" width="${m.size.x}" height="${m.size.y + 8}" rx="4" fill="#ebc487" opacity="0.95"/>`;
		const plats = st.platforms || [];
		for (let i = 1; i < plats.length; i++) {
			const r = plats[i];
			const mv = moving[i];
			if (mv) {
				if (mv.axis === "x") {
					shapes += `<line x1="${r.position.x - mv.amp}" y1="${r.position.y + 6}" x2="${r.position.x + r.size.x + mv.amp}" y2="${r.position.y + 6}" stroke="#ffd166" stroke-width="6" stroke-dasharray="18 14" opacity="0.55"/>`;
				} else if (mv.axis === "y") {
					const cx = r.position.x + r.size.x * 0.5;
					shapes += `<line x1="${cx}" y1="${r.position.y - mv.amp}" x2="${cx}" y2="${r.position.y + mv.amp}" stroke="#ffd166" stroke-width="6" stroke-dasharray="14 12" opacity="0.55"/>`;
				}
				shapes += `<rect x="${r.position.x}" y="${r.position.y}" width="${r.size.x}" height="16" rx="4" fill="#ffd166"/>`;
			} else {
				shapes += `<rect x="${r.position.x}" y="${r.position.y}" width="${r.size.x}" height="14" rx="3" fill="#8ae8ff" opacity="0.92"/>`;
			}
		}
		if (st.wind) {
			shapes += `<path d="M520 340 H940 M600 390 H1020" stroke="#8ae8ff" stroke-width="8" stroke-linecap="round" opacity="0.7"/>`;
		}
		return `<svg viewBox="160 260 1216 400" aria-hidden="true">${shapes}</svg>`;
	}

	_renderStocksHtml(f) {
		let html = "";
		for (let s = 0; s < Fighter.MAX_STOCKS; s++) {
			html += `<i class="${s < f.stocks ? "" : "is-lost"}"></i>`;
		}
		if (f.is_madeline()) {
			const maxD = f.max_dash_charges();
			for (let g = 0; g < maxD; g++) {
				const lost = g >= f.dash_charges;
				html += `<i class="is-dash ${lost ? "is-lost" : ""}"></i>`;
			}
		}
		return html;
	}

	_syncCombatHud(madTag) {
		const a = this.app;
		const els = this._hudEls;
		const p1 = a.p1;
		const p2 = a.p2;
		const st = a.stages[a.stage_idx];

		const p1Url = this._selectPortraitUrl(p1.char_name);
		const p2Url = this._selectPortraitUrl(p2.char_name);
		this._applyPortraitImg(els.p1Portrait, p1Url, this._isPixelSelectChar(p1.char_name));
		this._applyPortraitImg(els.p2Portrait, p2Url, this._isPixelSelectChar(p2.char_name));

		els.p1Tag.textContent = "P1";
		els.p2Tag.textContent = NetworkManager.is_online ? "P2" : a.training ? "MUÑECO" : (a.vs_bot ? "CPU" : "P2");

		els.p1Name.textContent = Fighter.display_name(p1.char_name);
		const p2Base = Fighter.display_name(p2.char_name);
		els.p2Name.textContent = (!NetworkManager.is_online && a.vs_bot && !a.training)
			? `${p2Base} (${a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty]})`
			: p2Base;

		this._syncFighterMeters(p1, els.p1Dmg, els.p1UltFill, els.p1UltTxt, els.p1Stocks);
		this._syncFighterMeters(p2, els.p2Dmg, els.p2UltFill, els.p2UltTxt, els.p2Stocks);

		this._syncTrainingPanel();

		els.modeKicker.textContent = NetworkManager.is_online
			? "COMBATE ONLINE"
			: a.training ? "ENTRENAMIENTO" : (a.vs_bot ? `VS CPU · ${a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty]}` : "2P LOCAL");

		const totalSec = Math.max(0, Math.ceil(a.time_left / 60.0));
		const mins = Math.floor(totalSec / 60);
		const secs = totalSec % 60;
		els.clock.textContent = a.training ? "∞" : `${mins}:${String(secs).padStart(2, "0")}`;
		els.clock.classList.toggle("is-low", totalSec <= 30);

		els.stageName.textContent = st.name;
		els.stageSub.textContent = `${st.location.toUpperCase()} · ${(st.mechanic || st.sub).toUpperCase()}`;

		let hint = "";
		if (!a.round_over) {
			const c1 = String(p1.char_name || "").toUpperCase();
			if (c1 === "FRAGA") hint = "FRAGA · MEDIA LUNA: ← ↓ →";
			else if (p1.is_madeline()) hint = "MADELINE · PATADA: DASH 8-DIR  |  PATADA + SALTO: WAVEDASH";
			else if (p1.is_yoseryago()) hint = "YOSERYAGO · Y / U / ENTER O BOTÓN ATACAR ABRE EL TECLADO  |  YOSER = LÍNEA SONIDO  |  YAGO = ESTRELLA REINA";
		}
		if (hint) {
			els.moveHint.hidden = false;
			els.moveHint.textContent = hint;
		} else {
			els.moveHint.hidden = true;
		}

		// Round callouts (READY / GO! / GAME!)
		let roundKey = "";
		if (a.intro > 45) roundKey = "READY";
		else if (a.intro > 0) roundKey = "GO";
		else if (a.round_over && a.over_timer <= 60) roundKey = "GAME";

		if (roundKey) {
			els.roundCall.hidden = false;
			if (roundKey !== this._roundKey) {
				this._roundKey = roundKey;
				if (roundKey === "READY") {
					els.roundSub.textContent = "PREPÁRATE";
					els.roundMain.textContent = "READY";
				} else if (roundKey === "GO") {
					els.roundSub.textContent = "¡A LUCHAR!";
					els.roundMain.textContent = "GO!";
				} else {
					els.roundSub.textContent = "COMBATE TERMINADO";
					els.roundMain.textContent = "GAME!";
				}
				els.roundMain.style.animation = "none";
				void els.roundMain.offsetWidth;
				els.roundMain.style.animation = "";
			}
		} else {
			els.roundCall.hidden = true;
			this._roundKey = "";
		}

		// Result overlay
		if (a.round_over && a.over_timer > 60) {
			els.resultOverlay.hidden = false;
			els.bottomHud.hidden = true;
			const frames = a.ONLINE_SELECT_RETURN_FRAMES || 240;
			const secsLeft = Math.max(0, Math.ceil((frames - a.over_timer) / 60));
			const rKey = [
				a.result_text,
				p1.stocks,
				p2.stocks,
				NetworkManager.is_online ? secsLeft : 0,
				a.result_idx | 0,
				madTag,
			].join("|");
			if (rKey !== this._resultKey) {
				this._resultKey = rKey;
				this._renderResultOverlay(secsLeft);
			}
		} else {
			els.resultOverlay.hidden = true;
			els.bottomHud.hidden = false;
			this._resultKey = "";
		}
	}

	_syncTrainingPanel() {
		const a = this.app;
		if (!this._trainingPanel) {
			const panel = document.createElement("aside");
			panel.className = "ac-training-panel";
			panel.setAttribute("aria-label", "Opciones de entrenamiento");
			panel.innerHTML = `<span class="ac-eyebrow">ENTRENAMIENTO</span>` + TRAINING_OPTIONS.map((o, i) => `
				<button type="button" class="ac-text-button" data-train="${i}">
					<span><kbd>${i + 1}</kbd> ${esc(o.label)}</span><b></b>
				</button>
			`).join("") + `<small>MANDO: SELECT abrir · A cambiar · B cerrar</small>`;
			this._preventFocus(panel);
			panel.querySelectorAll("[data-train]").forEach((btn) => {
				btn.addEventListener("click", () => {
					a.audio.unlock();
					if (a.page === a.Page.FIGHT) a._run_training_option(Number(btn.dataset.train));
				});
			});
			this.combatHud.appendChild(panel);
			this._trainingPanel = panel;
		}
		this._trainingPanel.hidden = !a.training;
		if (!a.training) return;
		this._trainingPanel.querySelectorAll("[data-train] b").forEach((el, i) => {
			const v = TRAINING_OPTIONS[i].value(a);
			if (el.textContent !== v) el.textContent = v;
			el.parentElement.classList.toggle("is-selected", i === a.training_focus);
		});
	}

	_applyPortraitImg(imgEl, url, isPixel) {
		if (!url) {
			imgEl.style.visibility = "hidden";
			if (imgEl.dataset.srcUrl) {
				imgEl.removeAttribute("src");
				imgEl.dataset.srcUrl = "";
			}
			return;
		}
		imgEl.style.visibility = "";
		imgEl.classList.toggle("is-pixel", isPixel);
		if (imgEl.dataset.srcUrl !== url) {
			imgEl.dataset.srcUrl = url;
			imgEl.src = url;
		}
	}

	_syncFighterMeters(f, dmgEl, ultFillEl, ultTxtEl, stocksEl) {
		const pct = Math.round(f.damage_percent);
		const pctStr = `${pct}%`;
		if (dmgEl.textContent !== pctStr) dmgEl.textContent = pctStr;
		dmgEl.classList.toggle("tier-warn", pct >= 50 && pct < 100);
		dmgEl.classList.toggle("tier-high", pct >= 100 && pct < 150);
		dmgEl.classList.toggle("tier-crit", pct >= 150);

		const ultFrac = Math.max(0, Math.min(100, f.ult_charge));
		ultFillEl.style.width = `${ultFrac.toFixed(1)}%`;
		const ready = f.ult_ready();
		ultFillEl.classList.toggle("is-ready", ready);
		ultTxtEl.classList.toggle("is-ready", ready);
		const ultStr = ready ? "★ ULTI LISTA ★" : `ULTI ${Math.floor(ultFrac)}%`;
		if (ultTxtEl.textContent !== ultStr) ultTxtEl.textContent = ultStr;

		const sk = `${f.stocks}|${f.is_madeline() ? f.dash_charges : -1}`;
		if (stocksEl.dataset.sk !== sk) {
			stocksEl.dataset.sk = sk;
			stocksEl.innerHTML = this._renderStocksHtml(f);
		}
	}

	_renderResultOverlay(secsLeft) {
		const a = this.app;
		const p1 = a.p1;
		const p2 = a.p2;
		const st = a.stages[a.stage_idx];
		const isOnline = NetworkManager.is_online;

		let winner = p1;
		let bigTitle = "EMPATE";
		let eyebrow = "COMBATE FINALIZADO";
		if (p1.stocks > p2.stocks || (p1.stocks === p2.stocks && p1.damage_percent < p2.damage_percent)) {
			winner = p1;
			bigTitle = isOnline ? (NetworkManager.is_host ? "¡VICTORIA!" : "DERROTA") : "¡VICTORIA!";
			eyebrow = "JUGADOR 1 GANA EL COMBATE";
		} else if (p2.stocks > p1.stocks || (p1.stocks === p2.stocks && p2.damage_percent < p1.damage_percent)) {
			winner = p2;
			if (isOnline) bigTitle = NetworkManager.is_host ? "DERROTA" : "¡VICTORIA!";
			else bigTitle = a.vs_bot ? "DERROTA" : "¡VICTORIA P2!";
			eyebrow = `${a.vs_bot && !isOnline ? "CPU" : "JUGADOR 2"} GANA EL COMBATE`;
		}

		const wUrl = this._portraitUrl(winner.char_name);
		const wPixel = this._isPixelChar(winner.char_name);
		const p1Name = Fighter.display_name(p1.char_name);
		const p2Name = Fighter.display_name(p2.char_name);
		const sel = a.result_idx | 0;

		const overlay = this._hudEls.resultOverlay;
		overlay.innerHTML = `
			${wUrl ? `<img class="ac-result-fighter ${wPixel ? "is-pixel" : ""}" src="${esc(wUrl)}" alt="${esc(Fighter.display_name(winner.char_name))}">` : ""}
			<div class="ac-result-copy">
				<span class="ac-eyebrow">${esc(eyebrow)}</span>
				<h1>${esc(bigTitle)}</h1>
				<p>${esc(a.result_text)}</p>
				<div class="ac-final-score"><span>${p1.stocks}</span><i>—</i><span>${p2.stocks}</span></div>
				<small>${isOnline
					? `VOLVIENDO A SELECCIÓN DE PERSONAJE EN ${secsLeft}s`
					: `${esc(p1Name)} (${Math.round(p1.damage_percent)}%) vs ${esc(p2Name)} (${Math.round(p2.damage_percent)}%) · ${esc(st.name)}`
				}</small>
				${isOnline
					? `<button type="button" class="ac-menu-primary" data-res-act="online-select"><span>VOLVER A SELECCIÓN</span><b>→</b></button>`
					: `
						<button type="button" class="ac-menu-primary ${sel === 0 ? "is-selected" : ""}" data-res-act="rematch" data-res-idx="0"><span>REVANCHA</span><b>↗</b></button>
						<button type="button" class="ac-result-secondary ${sel === 1 ? "is-selected" : ""}" data-res-act="reselect" data-res-idx="1">CAMBIAR LUCHADORES</button>
						<button type="button" class="ac-result-secondary ${sel === 2 ? "is-selected" : ""}" data-res-act="menu" data-res-idx="2">MENÚ PRINCIPAL</button>
						<em class="ac-result-hint">↑ ↓ ELEGIR · A ACEPTAR · B MENÚ</em>
					`
				}
			</div>
		`;

		this._preventFocus(overlay);
		overlay.querySelectorAll("[data-res-act]").forEach((btn) => {
			btn.addEventListener("pointerenter", () => {
				const idx = Number(btn.dataset.resIdx);
				if (!Number.isNaN(idx) && a.result_idx !== idx) {
					a.result_idx = idx;
					a._play_sfx(["menu_move"]);
				}
			});
			btn.addEventListener("click", () => {
				a.audio.unlock();
				const act = btn.dataset.resAct;
				if (act === "online-select") {
					if (NetworkManager.is_host) a._online_return_to_select();
					else NetworkManager.send_message({ type: "request_select" });
				} else if (act === "rematch") {
					a._play_sfx(["menu_select"]);
					a._start_fight();
				} else if (act === "reselect") {
					a._reset_fight_to_select();
				} else if (act === "menu") {
					a._play_sfx(["menu_back"]);
					a._leave_to_menu();
				}
			});
		});
	}

	_renderPauseDialog() {
		const a = this.app;
		const opts = [
			"CONTINUAR COMBATE",
			"OPCIONES Y CONTROLES",
			"REINICIAR COMBATE",
			"SALIR AL MENÚ PRINCIPAL",
		];
		this.dialogBackdrop.innerHTML = `
			<div class="ac-dialog" role="dialog" aria-modal="true" aria-label="Menú de pausa">
				<div class="ac-dialog-kicker">SUPER CANGREJOS BROS / PAUSA</div>
				<h2>PAUSA</h2>
				<p>${NetworkManager.is_online
					? "La partida online sigue en marcha en segundo plano."
					: "Combate pausado. ¿Listo para continuar?"}</p>
				<div class="ac-pause-list">
					${opts.map((lbl, i) => `
						<button type="button" class="ac-text-button ${i === a.pause_idx ? "is-selected" : ""}" data-pause-idx="${i}">
							<span>${esc(lbl)}</span>
							<b>${i === 0 ? "↗" : (i === 3 ? "✕" : "→")}</b>
						</button>
					`).join("")}
				</div>
			</div>
		`;
		this._preventFocus(this.dialogBackdrop);
		this.dialogBackdrop.querySelectorAll("[data-pause-idx]").forEach((btn) => {
			const idx = Number(btn.dataset.pauseIdx);
			btn.addEventListener("pointerenter", () => {
				if (a.pause_idx !== idx) {
					a.pause_idx = idx;
					a._play_sfx(["menu_move"]);
				}
			});
			btn.addEventListener("click", () => {
				a.audio.unlock();
				a.pause_idx = idx;
				a._on_confirm(1);
			});
		});
	}

	_renderOptionsDialog(isFs) {
		const a = this.app;
		const tabs = ["J1 TECLADO", "J1 MANDO", "J2 TECLADO", "J2 MANDO", "SISTEMA"];

		let rows = [];
		if (a.opt_tab <= 3) {
			const isP1 = a.opt_tab === 0 || a.opt_tab === 1;
			const isKeys = a.opt_tab === 0 || a.opt_tab === 2;
			for (const act of ACTION_ORDER) {
				const bound = isKeys
					? a._key_name((isP1 ? a.p1_keys : a.p2_keys)[act] ?? "")
					: a._joy_button_name((isP1 ? a.p1_pad : a.p2_pad)[act] ?? 0);
				rows.push([ACTION_LABELS[act], bound]);
			}
			rows.push(["Restablecer controles de este dispositivo", "RESTABLECER"]);
			rows.push(["Guardar y volver", "VOLVER"]);
		} else {
			rows = [
				["Música de fondo", !a.music_muted ? "ACTIVADA" : "SILENCIADA"],
				["Modo Pantalla Completa", isFs ? "SÍ" : "NO"],
				["Dificultad de la CPU (Bot)", `◄ ${a.CPU_DIFFICULTY_NAMES[a.cpu_difficulty]} ►`],
				["Visualizar Hitboxes / Debug (F1)", a.debug_boxes ? "ACTIVADO" : "DESACTIVADO"],
				["Restablecer TODOS los controles y ajustes", "RESTABLECER TODO"],
				["Guardar y volver", "VOLVER"],
			];
		}

		this.dialogBackdrop.innerHTML = `
			<div class="ac-dialog is-wide" role="dialog" aria-modal="true" aria-label="Ajustes y controles">
				<div class="ac-dialog-kicker">SUPER CANGREJOS BROS / AJUSTES</div>
				<h2>OPCIONES Y CONTROLES</h2>
				<p>Agarre: P1 = H · P2 = P · Mando = LB / RB &nbsp;|&nbsp; En agarre: dirección = lanzar, Puño = pellizco</p>
				<div class="ac-tabs" role="tablist">
					${tabs.map((t, i) => `
						<button type="button" class="ac-tab ${i === a.opt_tab ? "is-active" : ""}" data-opt-tab="${i}">${esc(t)}</button>
					`).join("")}
				</div>
				<div class="ac-opt-list">
					${rows.map((r, i) => `
						<button type="button" class="ac-opt-row ${i === a.opt_row ? "is-selected" : ""}" data-opt-row="${i}">
							<span>${esc(r[0])}</span>
							<span class="ac-opt-pill">${esc(r[1])}</span>
						</button>
					`).join("")}
				</div>
			</div>
		`;

		this._preventFocus(this.dialogBackdrop);
		this.dialogBackdrop.querySelectorAll("[data-opt-tab]").forEach((btn) => {
			const t = Number(btn.dataset.optTab);
			btn.addEventListener("click", () => {
				a.audio.unlock();
				a.opt_tab = t;
				a.opt_row = 0;
				a._play_sfx(["menu_move"]);
			});
		});
		this.dialogBackdrop.querySelectorAll("[data-opt-row]").forEach((btn) => {
			const r = Number(btn.dataset.optRow);
			btn.addEventListener("pointerenter", () => {
				if (a.opt_row !== r) {
					a.opt_row = r;
					a._play_sfx(["menu_move"]);
				}
			});
			btn.addEventListener("click", () => {
				a.audio.unlock();
				a.opt_row = r;
				a._on_confirm(1);
			});
		});
	}
}

// Teclado en pantalla de YOSERYAGO.
// Se usa en todas las plataformas: móvil, tablet, PC y navegadores de consola.
const ROWS = [
	["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
	["a", "s", "d", "f", "g", "h", "j", "k", "l"],
	["z", "x", "c", "v", "b", "n", "m"],
];

const WORDS = {
	yago: { kind: "yago", label: "¡YAGO! Estrella reina", mode: "attack" },
	yoser: { kind: "yoser", label: "¡YOSER! Líneas de sonido", mode: "attack" },
	yoseryago: { kind: "yoseryago", label: "¡YOSERYAGO! Ulti carnaval", mode: "ulti" },
};

export class TypingKeyboard {
	constructor(app) {
		this.app = app;
		this.isOpen = false;
		this.buffer = "";
		this.mode = "attack"; // "attack" | "ulti"
		this.root = null;
		this.display = null;
		this.subtitle = null;
		this._build();
	}

	_build() {
		if (typeof document === "undefined") return;
		const root = document.createElement("div");
		root.className = "yose-keyboard";
		root.setAttribute("aria-hidden", "true");
		root.innerHTML = `
			<div class="yose-kb-head">
				<div>
					<div class="yose-kb-title">YOSERYAGO</div>
					<div class="yose-kb-sub">Escribe <b>YOSER</b>, <b>YAGO</b> o <b>YOSERYAGO</b> (ulti)</div>
				</div>
				<button type="button" class="yose-kb-close" data-action="close" aria-label="Cerrar teclado">✕</button>
			</div>
			<div class="yose-kb-display" aria-live="polite"></div>
			<div class="yose-kb-rows"></div>
			<div class="yose-kb-actions">
				<button type="button" class="yose-kb-key yose-kb-wide" data-action="backspace">⌫ BORRAR</button>
				<button type="button" class="yose-kb-key yose-kb-wide yose-kb-ok" data-action="submit">ATACAR</button>
			</div>
		`;

		const rowsEl = root.querySelector(".yose-kb-rows");
		for (const row of ROWS) {
			const rowEl = document.createElement("div");
			rowEl.className = "yose-kb-row";
			for (const ch of row) {
				const btn = document.createElement("button");
				btn.type = "button";
				btn.className = "yose-kb-key";
				btn.dataset.key = ch;
				btn.textContent = ch.toUpperCase();
				rowEl.appendChild(btn);
			}
			rowsEl.appendChild(rowEl);
		}

		this.display = root.querySelector(".yose-kb-display");
		this.subtitle = root.querySelector(".yose-kb-sub");
		this.root = root;
		this.app.uiRoot.appendChild(root);

		// Botón flotante para abrir el teclado con ratón (PC / portátil).
		// En móvil se oculta: allí ya está el botón ATACAR de los controles táctiles.
		const launch = document.createElement("button");
		launch.type = "button";
		launch.className = "yose-launch";
		launch.textContent = "TECLADO: YAGO / YOSER";
		launch.setAttribute("aria-label", "Abrir teclado de YOSERYAGO");
		launch.addEventListener("pointerdown", (e) => {
			e.preventDefault();
			e.stopPropagation();
			this._audio_unlock();
			this.open();
		});
		this.launchBtn = launch;
		this.app.uiRoot.appendChild(launch);

		const stop = (e) => {
			e.preventDefault();
			e.stopPropagation();
		};
		root.addEventListener("pointerdown", (e) => {
			stop(e);
			const btn = e.target.closest("[data-key], [data-action]");
			if (!btn) return;
			this._audio_unlock();
			if (btn.dataset.action === "close") return this.close();
			if (btn.dataset.action === "backspace") return this._backspace();
			if (btn.dataset.action === "submit") return this._submit();
			if (btn.dataset.key) this._type(btn.dataset.key);
		});
		for (const ev of ["touchstart", "touchmove", "touchend", "click"]) {
			root.addEventListener(ev, (e) => {
				if (ev !== "click") e.preventDefault();
				e.stopPropagation();
			}, { passive: false });
		}
	}

	_audio_unlock() {
		if (this.app && this.app.audio) this.app.audio.unlock();
	}

	open(mode = "attack") {
		if (!this.root || !this.app || this.app.page !== 3) return;
		this.buffer = "";
		this.mode = mode === "ulti" ? "ulti" : "attack";
		this.isOpen = true;
		this.root.setAttribute("aria-hidden", "false");
		this.root.classList.add("is-open");
		this._update();
		this.refreshLaunch();
	}

	close() {
		this.isOpen = false;
		this.buffer = "";
		if (!this.root) return;
		this.root.setAttribute("aria-hidden", "true");
		this.root.classList.remove("is-open");
		this.refreshLaunch();
	}

	// Muestra u oculta el botón flotante de PC según el personaje y la pantalla.
	refreshLaunch() {
		if (!this.launchBtn || !this.app) return;
		const active = typeof this.app._is_yoseryago_active === "function" && this.app._is_yoseryago_active();
		this.launchBtn.classList.toggle("is-visible", Boolean(active) && !this.isOpen);
	}

	_type(ch) {
		if (!this.isOpen) return;
		if (this.display) this.display.classList.remove("is-bad");
		this.buffer = (this.buffer + String(ch).toLowerCase()).slice(-12);
		this._update();
		const word = WORDS[this.buffer];
		if (word && word.mode === this.mode) this._commit(word);
	}

	_backspace() {
		if (!this.isOpen) return;
		this.buffer = this.buffer.slice(0, -1);
		this._update();
	}

	_submit() {
		if (!this.isOpen) return;
		const word = WORDS[this.buffer];
		if (word && word.mode === this.mode) this._commit(word);
		else this._reject();
	}

	_reject() {
		if (!this.root) return;
		const box = this.display;
		if (!box) return;
		box.classList.remove("is-bad");
		// Reinicia la animación de error.
		void box.offsetWidth;
		box.classList.add("is-bad");
		this.app._play_sfx?.(["menu_back"]);
	}

	_commit(word) {
		this._audio_unlock();
		this.app._trigger_yose_attack(word.kind);
		this.app._toast?.(word.label);
		this.close();
	}

	_update() {
		if (!this.display) return;
		if (this.subtitle) {
			this.subtitle.innerHTML = this.mode === "ulti"
				? 'Escribe <b>YOSERYAGO</b> para lanzar la ULTI'
				: 'Escribe <b>YOSER</b> (línea horizontal) o <b>YAGO</b> (estrella reina)';
		}
		if (this.buffer.length === 0) {
			this.display.innerHTML = this.mode === "ulti"
				? '<span class="yose-kb-ghost">YOSERYAGO</span>'
				: '<span class="yose-kb-ghost">YAGO / YOSER</span>';
		} else {
			this.display.textContent = this.buffer.toUpperCase();
		}
	}

	// Devuelve true si el evento lo ha consumido el teclado.
	handlePhysicalKey(e) {
		if (!this.isOpen) return false;
		const key = String(e.key || "");
		if (key === "Escape") {
			this.close();
			return true;
		}
		if (key === "Backspace") {
			this._backspace();
			return true;
		}
		if (key === "Enter") {
			this._submit();
			return true;
		}
		if (/^[a-zA-Z]$/.test(key)) {
			if (!e.repeat) this._type(key);
			return true;
		}
		// Bloquea el resto de teclas del juego mientras se escribe.
		return key.length === 1;
	}
}

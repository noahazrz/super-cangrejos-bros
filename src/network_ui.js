import { Signal } from "./core.js";
import { NetworkManager } from "./network_manager.js";

export class NetworkUI {
	constructor(parentApp, uiRoot) {
		this.parentApp = parentApp;
		this.uiRoot = uiRoot;
		this.closed = new Signal();
		this.lan_cache = [];
		this._destroyed = false;

		this._buildDOM();
		this._bindSignals();
	}

	_buildDOM() {
		this.overlay = document.createElement("div");
		this.overlay.className = "net-overlay";

		this.panel = document.createElement("div");
		this.panel.className = "net-panel";
		this.overlay.appendChild(this.panel);

		const btnClose = document.createElement("button");
		btnClose.className = "net-close";
		btnClose.type = "button";
		btnClose.textContent = "✕";
		btnClose.onclick = () => {
			NetworkManager.disconnect_game();
			this.closed.emit();
			this.destroy();
		};
		this.panel.appendChild(btnClose);

		this.status_label = document.createElement("div");
		this.status_label.className = "net-status";
		this.panel.appendChild(this.status_label);

		this._build_main_menu();
		this._build_host_menu();
		this._build_join_menu();
		this._build_room_menu();

		this.uiRoot.appendChild(this.overlay);
	}

	_showSection(section) {
		for (const el of [this.main_vbox, this.host_vbox, this.join_vbox, this.room_vbox]) {
			if (el === section) el.classList.remove("net-hidden");
			else el.classList.add("net-hidden");
		}
	}

	_build_main_menu() {
		this.main_vbox = document.createElement("div");
		this.main_vbox.style.display = "flex";
		this.main_vbox.style.flexDirection = "column";
		this.main_vbox.style.gap = "18px";

		const title = document.createElement("div");
		title.className = "net-title";
		title.textContent = "MULTIJUGADOR ONLINE";
		this.main_vbox.appendChild(title);

		const btnHost = document.createElement("button");
		btnHost.className = "net-btn";
		btnHost.type = "button";
		btnHost.textContent = "Crear Partida (Host)";
		btnHost.onclick = () => this._showSection(this.host_vbox);

		const btnJoin = document.createElement("button");
		btnJoin.className = "net-btn";
		btnJoin.type = "button";
		btnJoin.textContent = "Unirse a Partida (Cliente)";
		btnJoin.onclick = () => this._showSection(this.join_vbox);

		this.main_vbox.appendChild(btnHost);
		this.main_vbox.appendChild(btnJoin);
		this.panel.appendChild(this.main_vbox);
	}

	_build_host_menu() {
		this.host_vbox = document.createElement("div");
		this.host_vbox.className = "net-hidden";
		this.host_vbox.style.display = "flex";
		this.host_vbox.style.flexDirection = "column";
		this.host_vbox.style.gap = "12px";

		const labelTitle = document.createElement("div");
		labelTitle.className = "net-title";
		labelTitle.textContent = "Hostear Partida";
		this.host_vbox.appendChild(labelTitle);

		this.host_name_edit = document.createElement("input");
		this.host_name_edit.className = "net-input";
		this.host_name_edit.type = "text";
		this.host_name_edit.placeholder = "Nombre de tu sala...";
		this.host_vbox.appendChild(this.host_name_edit);

		this.host_start_btn = document.createElement("button");
		this.host_start_btn.className = "net-btn net-btn-primary";
		this.host_start_btn.type = "button";
		this.host_start_btn.textContent = "Crear Sala Online";
		this.host_start_btn.onclick = () => {
			const n = this.host_name_edit.value.trim() || "Sala de Jugador";
			NetworkManager.start_host(n);
			this.ip_info_label.innerHTML = `Código de sala:<br><span class="net-code-big">${NetworkManager.room_code}</span>`;
			this._showSection(this.room_vbox);
			this._update_room_ui();
		};
		this.host_vbox.appendChild(this.host_start_btn);

		this.ip_info_label = document.createElement("div");
		this.ip_info_label.className = "net-code-box";
		this.host_vbox.appendChild(this.ip_info_label);

		const btnBack = document.createElement("button");
		btnBack.className = "net-btn";
		btnBack.type = "button";
		btnBack.textContent = "Atrás";
		btnBack.onclick = () => {
			if (NetworkManager.is_online) NetworkManager.disconnect_game();
			this._showSection(this.main_vbox);
		};
		this.host_vbox.appendChild(btnBack);

		this.panel.appendChild(this.host_vbox);
	}

	_build_join_menu() {
		this.join_vbox = document.createElement("div");
		this.join_vbox.className = "net-hidden";
		this.join_vbox.style.display = "flex";
		this.join_vbox.style.flexDirection = "column";
		this.join_vbox.style.gap = "10px";

		const labelLan = document.createElement("div");
		labelLan.className = "net-label";
		labelLan.textContent = "Partidas en Red Local (LAN)";
		this.join_vbox.appendChild(labelLan);

		this.lobby_list = document.createElement("div");
		this.lobby_list.className = "net-list";
		this.lobby_list.textContent = "En navegador web conéctate usando el código de sala.";
		this.join_vbox.appendChild(this.lobby_list);

		const sep = document.createElement("hr");
		sep.className = "net-sep";
		this.join_vbox.appendChild(sep);

		const labelIp = document.createElement("div");
		labelIp.className = "net-label";
		labelIp.textContent = "Unirse con código de sala";
		this.join_vbox.appendChild(labelIp);

		const row = document.createElement("div");
		row.className = "net-row";

		this.ip_edit = document.createElement("input");
		this.ip_edit.className = "net-input";
		this.ip_edit.type = "text";
		this.ip_edit.placeholder = "Código de sala";
		this.ip_edit.maxLength = 12;
		this.ip_edit.autocapitalize = "characters";
		this.ip_edit.autocomplete = "off";
		this.ip_edit.spellcheck = false;
		this.ip_edit.enterKeyHint = "go";

		const joinBtn = document.createElement("button");
		joinBtn.className = "net-btn";
		joinBtn.type = "button";
		joinBtn.textContent = "Conectar";

		const doJoin = () => {
			const clean = this.ip_edit.value.trim();
			if (clean !== "") NetworkManager.join_server(clean);
		};
		joinBtn.onclick = doJoin;
		this.ip_edit.onkeydown = (e) => {
			if (e.key === "Enter") {
				e.preventDefault();
				doJoin();
			}
		};

		row.appendChild(this.ip_edit);
		row.appendChild(joinBtn);
		this.join_vbox.appendChild(row);

		const btnBack = document.createElement("button");
		btnBack.className = "net-btn";
		btnBack.type = "button";
		btnBack.textContent = "Atrás";
		btnBack.onclick = () => {
			if (NetworkManager.is_online) NetworkManager.disconnect_game();
			this._showSection(this.main_vbox);
		};
		this.join_vbox.appendChild(btnBack);

		this.panel.appendChild(this.join_vbox);
	}

	_build_room_menu() {
		this.room_vbox = document.createElement("div");
		this.room_vbox.className = "net-hidden";
		this.room_vbox.style.display = "flex";
		this.room_vbox.style.flexDirection = "column";
		this.room_vbox.style.gap = "16px";

		this.players_label = document.createElement("div");
		this.players_label.className = "net-code-box";
		this.players_label.textContent = "SALA DE ESPERA\nEsperando jugadores...";
		this.room_vbox.appendChild(this.players_label);

		const btnShare = document.createElement("button");
		btnShare.className = "net-btn";
		btnShare.type = "button";
		btnShare.textContent = "Compartir código";
		btnShare.onclick = async () => {
			const code = NetworkManager.room_code;
			try {
				if (navigator.share) {
					await navigator.share({ text: `Únete a mi sala de Super Cangrejos Bros: ${code}` });
				} else {
					await navigator.clipboard.writeText(code);
					this._onStatus("Código copiado", false);
				}
			} catch {}
		};
		this.room_vbox.appendChild(btnShare);

		this.play_game_btn = document.createElement("button");
		this.play_game_btn.className = "net-btn net-btn-primary";
		this.play_game_btn.type = "button";
		this.play_game_btn.textContent = "¡IR A SELECCIÓN DE PERSONAJE!";
		this.play_game_btn.onclick = () => {
			if (NetworkManager.is_host) {
				NetworkManager.send_message({ type: "enter_select" });
				this._enter_select_local();
			}
		};
		this.room_vbox.appendChild(this.play_game_btn);

		const btnBack = document.createElement("button");
		btnBack.className = "net-btn";
		btnBack.type = "button";
		btnBack.textContent = "Salir de la Sala";
		btnBack.onclick = () => {
			NetworkManager.disconnect_game();
			this._showSection(this.main_vbox);
		};
		this.room_vbox.appendChild(btnBack);

		this.panel.appendChild(this.room_vbox);
	}

	_bindSignals() {
		this._onStatus = (msg, error) => {
			this.status_label.textContent = msg;
			this.status_label.style.color = error ? "#ff4d6d" : "#2ecc71";
		};
		this._onLanFound = (ip, name, port) => {
			if (this.lan_cache.some((x) => x.ip === ip)) return;
			if (this.lan_cache.length === 0) this.lobby_list.innerHTML = "";
			this.lan_cache.push({ ip, port });
			const item = document.createElement("div");
			item.className = "net-list-item";
			item.textContent = `LAN | ${name} (${ip})`;
			item.onclick = () => NetworkManager.join_server(ip, port);
			this.lobby_list.appendChild(item);
		};
		this._onPlayerJoined = () => this._update_room_ui();
		this._onPlayerLeft = () => {
			this._update_room_ui();
			if (!NetworkManager.is_host) {
				this.status_label.textContent = "Un jugador se desconectó.";
			}
		};
		this._onJoinSuccess = () => {
			this._showSection(this.room_vbox);
			this._update_room_ui();
		};
		this._onServerDied = () => {
			this._showSection(this.main_vbox);
		};
		this._onNetMsg = (data) => {
			if (data.type === "enter_select" && !NetworkManager.is_host) {
				this._enter_select_local();
			}
		};

		NetworkManager.connection_status.connect(this._onStatus);
		NetworkManager.lan_lobby_found.connect(this._onLanFound);
		NetworkManager.player_connected.connect(this._onPlayerJoined);
		NetworkManager.player_disconnected.connect(this._onPlayerLeft);
		NetworkManager.join_success.connect(this._onJoinSuccess);
		NetworkManager.server_disconnected.connect(this._onServerDied);
		NetworkManager.message_received.connect(this._onNetMsg);
	}

	_enter_select_local() {
		if (this.parentApp && typeof this.parentApp._enter_select === "function") {
			this.parentApp._enter_select();
		}
	}

	_update_room_ui() {
		const c = NetworkManager.player_count;
		this.players_label.innerHTML = `SALA DE ESPERA<br>Código: <span class="net-code-big">${NetworkManager.room_code}</span><br>Jugadores conectados: ${c}`;
		this.play_game_btn.disabled = !NetworkManager.is_host;
		this.play_game_btn.textContent = NetworkManager.is_host
			? "¡IR A SELECCIÓN DE PERSONAJE!"
			: "ESPERANDO A QUE EL HOST INICIE...";
	}

	destroy() {
		if (this._destroyed) return;
		this._destroyed = true;
		NetworkManager.connection_status.disconnect(this._onStatus);
		NetworkManager.lan_lobby_found.disconnect(this._onLanFound);
		NetworkManager.player_connected.disconnect(this._onPlayerJoined);
		NetworkManager.player_disconnected.disconnect(this._onPlayerLeft);
		NetworkManager.join_success.disconnect(this._onJoinSuccess);
		NetworkManager.server_disconnected.disconnect(this._onServerDied);
		NetworkManager.message_received.disconnect(this._onNetMsg);
		if (this.overlay && this.overlay.parentNode) {
			this.overlay.parentNode.removeChild(this.overlay);
		}
	}
}

import { Signal } from "./core.js";

const DEFAULT_SIGNALING_URL = "wss://fight-signaling.onrender.com";

function resolveSignalingUrl() {
	if (typeof window !== "undefined" && window.location && window.location.search) {
		const params = new URLSearchParams(window.location.search);
		const custom = params.get("server");
		if (custom && (custom.startsWith("wss://") || custom.startsWith("ws://"))) {
			return custom;
		}
	}
	return DEFAULT_SIGNALING_URL;
}

const SIGNALING_URL = resolveSignalingUrl();

class NetworkManagerClass {
	constructor() {
		this.connection_status = new Signal();
		this.lan_lobby_found = new Signal();
		this.public_ip_fetched = new Signal();
		this.player_connected = new Signal();
		this.player_disconnected = new Signal();
		this.join_success = new Signal();
		this.server_disconnected = new Signal();
		this.message_received = new Signal();

		this.is_online = false;
		this.is_host = false;
		this.room_code = "";
		this.player_number = 0;
		this.player_count = 1;

		this.socket = null;
		this._intentional_close = false;
		this._last_wake_at = 0;
		this._retry_timer = null;
		this._connect_started_at = 0;
	}

	wake_server() {
		if (typeof fetch !== "function") return;
		const now = Date.now();
		if (now - this._last_wake_at < 60000) return;
		this._last_wake_at = now;
		const httpUrl = SIGNALING_URL.replace(/^wss:\/\//, "https://").replace(/^ws:\/\//, "http://");
		fetch(httpUrl, { mode: "no-cors" }).catch(() => {});
	}

	start_host(_room_name = "") {
		this.is_online = true;
		this.is_host = true;
		this.room_code = this._make_code();
		this._connect();
	}

	join_server(code, _port = 0) {
		this.is_online = true;
		this.is_host = false;
		this.room_code = String(code || "").trim().toUpperCase();
		this._connect();
	}

	disconnect_game() {
		this._intentional_close = true;
		this.is_online = false;
		if (this._retry_timer != null) {
			clearTimeout(this._retry_timer);
			this._retry_timer = null;
		}
		if (this.socket) {
			try {
				this.socket.close();
			} catch {}
			this.socket = null;
		}
		this.player_count = 1;
		this.player_number = 0;
	}

	send_message(data) {
		if (this.socket && this.socket.readyState === WebSocket.OPEN) {
			this.socket.send(JSON.stringify(data));
		}
	}

	_make_code() {
		const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
		let code = "";
		for (let i = 0; i < 4; i++) {
			code += chars[Math.floor(Math.random() * chars.length)];
		}
		return code;
	}

	_connect(isRetry = false) {
		this._intentional_close = false;
		this.player_count = 1;
		if (!isRetry) this._connect_started_at = Date.now();
		if (this._retry_timer != null) {
			clearTimeout(this._retry_timer);
			this._retry_timer = null;
		}
		if (this.socket) {
			try {
				this.socket.close();
			} catch {}
			this.socket = null;
		}

		try {
			this.socket = new WebSocket(SIGNALING_URL);
		} catch {
			this.connection_status.emit("No se pudo iniciar la conexión", true);
			return;
		}

		this.connection_status.emit(
			isRetry
				? "Despertando servidor gratuito... reintentando conexión"
				: "Conectando... (la primera vez puede tardar hasta 1 minuto)",
			false
		);

		const sock = this.socket;
		let opened = false;
		sock.onopen = () => {
			if (this.socket !== sock) return;
			opened = true;
			this.connection_status.emit("Conectado al servidor", false);
			this.send_message({ type: "join", room: this.room_code });
		};

		sock.onmessage = (ev) => {
			if (this.socket !== sock) return;
			try {
				const parsed = JSON.parse(ev.data);
				if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
					this._handle(parsed);
				}
			} catch {}
		};

		sock.onerror = () => {
			// Handled on close
		};

		sock.onclose = () => {
			if (this.socket !== sock) return;
			if (!this._intentional_close && !opened && Date.now() - this._connect_started_at < 75000) {
				this.connection_status.emit("Despertando servidor gratuito... esperando arranque", false);
				this._retry_timer = setTimeout(() => {
					this._retry_timer = null;
					if (!this._intentional_close && this.is_online) {
						this._connect(true);
					}
				}, 2500);
				return;
			}
			this.is_online = false;
			if (!this._intentional_close) {
				this.connection_status.emit("Conexión perdida", true);
				this.server_disconnected.emit();
			}
		};
	}

	_fail(msg) {
		this.connection_status.emit(msg, true);
		this.disconnect_game();
		this.server_disconnected.emit();
	}

	_handle(data) {
		switch (data.type || "") {
			case "joined":
				this.player_number = Number(data.player) | 0;
				if (this.is_host && this.player_number !== 1) {
					this._fail("Ese código ya está en uso, inténtalo de nuevo");
				} else if (!this.is_host && this.player_number === 1) {
					this._fail("Sala no encontrada");
				} else if (this.is_host) {
					this.connection_status.emit(`Sala creada. Código: ${this.room_code}`, false);
				} else {
					this.player_count = 2;
					this.join_success.emit();
				}
				break;
			case "peer_joined":
				this.player_count = 2;
				this.player_connected.emit(2);
				break;
			case "peer_left":
				this.player_count = 1;
				this.player_disconnected.emit(this.is_host ? 2 : 1);
				if (!this.is_host) {
					this.disconnect_game();
					this.server_disconnected.emit();
				}
				break;
			case "room_full":
				this._fail("La sala está llena");
				break;
			default:
				this.message_received.emit(data);
				break;
		}
	}
}

export const NetworkManager = new NetworkManagerClass();

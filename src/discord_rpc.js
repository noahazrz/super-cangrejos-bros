import { Signal } from "./core.js";

// Browser stub for DiscordRPC (desktop IPC pipes are unavailable in web browsers)
export class DiscordRPC {
	constructor() {
		this.app_id = "";
		this.connected_to_discord = new Signal();
		this.disconnected_from_discord = new Signal();
	}

	update(_details, _state, _large_image = "", _large_text = "", _small_image = "", _small_text = "") {
		// No-op in browser
	}

	clear() {
		// No-op in browser
	}

	disconnect_rpc() {
		// No-op in browser
	}
}

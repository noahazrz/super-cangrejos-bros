import { Color, Rect2 } from "./core.js";

export class StageData {
	static STAGES = [
		{
			id: "aviles", name: "AVILÉS", location: "Asturias",
			sub: "Centro Cultural Niemeyer Flotante", desc: "Isla de vanguardia sobre el abismo de la ría.",
			image: "res://backgrounds/aviles.png", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(340, 600, 856, 28),
			platforms: [new Rect2(340, 600, 856, 28), new Rect2(430, 470, 200, 12), new Rect2(906, 470, 200, 12), new Rect2(668, 360, 200, 12)],
		},
		{
			id: "oviedo", name: "OVIEDO", location: "Asturias",
			sub: "San Salvador en el Cielo", desc: "Bastión gótico monumental suspendido en el vacío.",
			image: "res://backgrounds/oviedo.png", color: Color.fromHex("ffd166"),
			main_stage: new Rect2(300, 600, 936, 28),
			platforms: [new Rect2(300, 600, 936, 28), new Rect2(420, 480, 210, 12), new Rect2(906, 480, 210, 12), new Rect2(658, 370, 220, 12)],
		},
		{
			id: "gijon", name: "GIJÓN", location: "Asturias",
			sub: "Muro de San Lorenzo Aéreo", desc: "Paseo marítimo flotante con corrientes de viento cantábrico.",
			image: "res://backgrounds/gijon.png", color: Color.fromHex("4cc9f0"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [new Rect2(320, 600, 896, 28), new Rect2(380, 490, 200, 12), new Rect2(956, 490, 200, 12), new Rect2(668, 410, 200, 12)],
		},
		{
			id: "desierto", name: "DESIERTO", location: "Sáhara",
			sub: "Duna Flotante del Sol", desc: "Isla de arena ardiente suspendida en una tormenta eterna.",
			image: "res://backgrounds/desierto.png", color: Color.fromHex("ff8c42"),
			main_stage: new Rect2(350, 600, 836, 28),
			platforms: [new Rect2(350, 600, 836, 28), new Rect2(450, 475, 190, 12), new Rect2(896, 475, 190, 12), new Rect2(673, 365, 190, 12)],
		},
		{
			id: "ciudad", name: "CIUDAD", location: "Metrópolis",
			sub: "Rooftop de Neón en las Alturas", desc: "Terraza rascacielos iluminada sobre el abismo urbano.",
			image: "res://backgrounds/ciudad.png", color: Color.fromHex("e63946"),
			main_stage: new Rect2(330, 600, 876, 28),
			platforms: [new Rect2(330, 600, 876, 28), new Rect2(420, 480, 210, 12), new Rect2(906, 480, 210, 12), new Rect2(663, 370, 210, 12)],
		},
		{
			id: "bosque", name: "BOSQUE", location: "Muniellos",
			sub: "Roble Milenario Flotante", desc: "Santuario natural suspendido sobre las nubes asturianas.",
			image: "res://backgrounds/bosque.png", color: Color.fromHex("2ecc71"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [new Rect2(310, 600, 916, 28), new Rect2(410, 470, 220, 12), new Rect2(906, 470, 220, 12), new Rect2(658, 360, 220, 12)],
		},
		{
			id: "carreno_miranda", name: "CARREÑO MIRANDA", location: "Avilés",
			sub: "Instituto Histórico Flotante", desc: "Palacio del saber suspendido sobre el cielo de la villa.",
			image: "res://backgrounds/carreno_miranda.png", color: Color.fromHex("ffd166"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [new Rect2(320, 600, 896, 28), new Rect2(400, 480, 200, 12), new Rect2(936, 480, 200, 12), new Rect2(668, 380, 200, 12)],
		},
		{
			id: "candas", name: "CANDÁS", location: "Carreño",
			sub: "Faro de San Antonio y Puerto Aéreo", desc: "Muelle marinero y acantilados azotados por la brisa cantábrica.",
			image: "res://backgrounds/candas.png", color: Color.fromHex("4cc9f0"),
			main_stage: new Rect2(300, 600, 936, 28),
			platforms: [new Rect2(300, 600, 936, 28), new Rect2(360, 490, 220, 12), new Rect2(956, 490, 220, 12), new Rect2(658, 390, 220, 12)],
		},
		{
			id: "sonia", name: "SONIA", location: "Zona Nocturna",
			sub: "Terraza Electrónica Neon Sky", desc: "Rooftop psicodélico de luces de neón y sintetizadores en las alturas.",
			image: "res://backgrounds/sonia.png", color: Color.fromHex("ff4d6d"),
			main_stage: new Rect2(340, 600, 856, 28),
			platforms: [new Rect2(340, 600, 856, 28), new Rect2(440, 470, 190, 12), new Rect2(906, 470, 190, 12), new Rect2(673, 360, 190, 12)],
		},
		{
			id: "delfin", name: "DELFÍN", location: "Mar Cantábrico",
			sub: "Laguna Flotante y Corrientes Marinas", desc: "Santuario acuático celestial donde saltan delfines sobre el abismo.",
			image: "res://backgrounds/delfin.png", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [new Rect2(310, 600, 916, 28), new Rect2(390, 480, 210, 12), new Rect2(936, 480, 210, 12), new Rect2(663, 370, 210, 12)],
		},
		{
			id: "cacho", name: "CACHO", location: "Cordillera",
			sub: "Mirador del Cachopo de Oro", desc: "Terraza monumental con vistas panorámicas al atardecer asturiano.",
			image: "res://backgrounds/cacho.png", color: Color.fromHex("ff8c42"),
			main_stage: new Rect2(330, 600, 876, 28),
			platforms: [new Rect2(330, 600, 876, 28), new Rect2(420, 475, 200, 12), new Rect2(916, 475, 200, 12), new Rect2(668, 370, 200, 12)],
		},
		{
			id: "la_rocica", name: "LA ROCICA", location: "Avilés",
			sub: "Estación Ferroviaria Flotante", desc: "Apeadero asturiano suspendido entre vías, andenes y catenarias.",
			image: "res://backgrounds/la_rocica.jpg", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [new Rect2(310, 600, 916, 28), new Rect2(410, 475, 200, 12), new Rect2(926, 475, 200, 12), new Rect2(668, 370, 200, 12)],
		},
	];

	static count() {
		return StageData.STAGES.length;
	}

	static get_stage(idx) {
		if (idx >= 0 && idx < StageData.STAGES.length) {
			return StageData.STAGES[idx];
		}
		return StageData.STAGES[0];
	}

	static find_index_by_id(id_str) {
		for (let i = 0; i < StageData.STAGES.length; i++) {
			if (StageData.STAGES[i].id === id_str) return i;
		}
		return 0;
	}
}

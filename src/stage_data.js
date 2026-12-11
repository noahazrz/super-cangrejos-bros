import { Color, Rect2 } from "./core.js";

export class StageData {
	static STAGES = [
		{
			id: "aviles", name: "AVILÉS", location: "Asturias",
			sub: "Centro Cultural Niemeyer Flotante", desc: "Isla de vanguardia sobre el abismo de la ría.",
			mechanic: "CÚPULA Y ALAS ALTAS",
			image: "res://backgrounds/aviles.png", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(340, 600, 856, 28),
			platforms: [
				new Rect2(340, 600, 856, 28),
				new Rect2(628, 485, 280, 12),
				new Rect2(345, 380, 175, 12),
				new Rect2(1016, 380, 175, 12),
			],
		},
		{
			id: "oviedo", name: "OVIEDO", location: "Asturias",
			sub: "San Salvador en el Cielo", desc: "Bastión gótico monumental suspendido en el vacío.",
			mechanic: "CLÁSICO · 3 PLATAFORMAS",
			image: "res://backgrounds/oviedo.png", color: Color.fromHex("ffd166"),
			main_stage: new Rect2(300, 600, 936, 28),
			platforms: [
				new Rect2(300, 600, 936, 28),
				new Rect2(410, 480, 210, 12),
				new Rect2(916, 480, 210, 12),
				new Rect2(658, 365, 220, 12),
			],
		},
		{
			id: "gijon", name: "GIJÓN", location: "Asturias",
			sub: "Muro de San Lorenzo Aéreo", desc: "Paseo marítimo flotante con corrientes de viento cantábrico.",
			mechanic: "BRISA CANTÁBRICA · 2 PLAT.",
			wind: { amp: 0.65, freq: 0.015 },
			image: "res://backgrounds/gijon.png", color: Color.fromHex("4cc9f0"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(340, 495, 220, 12),
				new Rect2(976, 495, 220, 12),
			],
		},
		{
			id: "desierto", name: "DESIERTO", location: "Sáhara",
			sub: "Duna Flotante del Sol", desc: "Isla de arena ardiente suspendida en una tormenta eterna.",
			mechanic: "DESTINO FINAL · SIN PLAT.",
			image: "res://backgrounds/desierto.png", color: Color.fromHex("ff8c42"),
			main_stage: new Rect2(330, 600, 876, 28),
			platforms: [
				new Rect2(330, 600, 876, 28),
			],
		},
		{
			id: "ciudad", name: "CIUDAD", location: "Metrópolis",
			sub: "Rooftop de Neón en las Alturas", desc: "Terraza rascacielos iluminada sobre el abismo urbano.",
			mechanic: "2 ASCENSORES VERTICALES",
			image: "res://backgrounds/ciudad.png", color: Color.fromHex("e63946"),
			main_stage: new Rect2(330, 600, 876, 28),
			platforms: [
				new Rect2(330, 600, 876, 28),
				new Rect2(370, 455, 175, 12),
				new Rect2(991, 455, 175, 12),
			],
			moving: {
				1: { axis: "y", amp: 75, freq: 0.028, phase: 0 },
				2: { axis: "y", amp: 75, freq: 0.028, phase: Math.PI },
			},
		},
		{
			id: "bosque", name: "BOSQUE", location: "Muniellos",
			sub: "Roble Milenario Flotante", desc: "Santuario natural suspendido sobre las nubes asturianas.",
			mechanic: "COPA ASIMÉTRICA",
			image: "res://backgrounds/bosque.png", color: Color.fromHex("2ecc71"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(340, 505, 210, 12),
				new Rect2(950, 470, 220, 12),
				new Rect2(570, 385, 310, 12),
			],
		},
		{
			id: "carreno_miranda", name: "CARREÑO MIRANDA", location: "Avilés",
			sub: "Instituto Histórico Flotante", desc: "Palacio del saber suspendido sobre el cielo de la villa.",
			mechanic: "DOBLE PISO ALINEADO",
			image: "res://backgrounds/carreno_miranda.png", color: Color.fromHex("ffd166"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(350, 485, 190, 12),
				new Rect2(673, 485, 190, 12),
				new Rect2(996, 485, 190, 12),
			],
		},
		{
			id: "candas", name: "CANDÁS", location: "Carreño",
			sub: "Faro de San Antonio y Puerto Aéreo", desc: "Muelle marinero y acantilados azotados por la brisa cantábrica.",
			mechanic: "FARO ALTO Y MUELLE SALIENTE",
			image: "res://backgrounds/candas.png", color: Color.fromHex("4cc9f0"),
			main_stage: new Rect2(320, 600, 880, 28),
			platforms: [
				new Rect2(320, 600, 880, 28),
				new Rect2(350, 490, 175, 12),
				new Rect2(380, 380, 155, 12),
				new Rect2(1010, 515, 250, 12),
			],
		},

		{
			id: "olot", name: "OLOT", location: "Girona",
			sub: "Plaça Major y Volcanes de la Garrotxa", desc: "Corazón de Olot suspendido entre volcanes y arcadas.",
			mechanic: "PLAZA CATALANA · 3 PLAT.",
			image: "res://backgrounds/olot.jpg", color: Color.fromHex("7cb342"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(360, 485, 210, 12),
				new Rect2(966, 485, 210, 12),
				new Rect2(658, 370, 220, 12),
			],
		},

		{
			id: "barcelona", name: "BARCELONA", location: "Catalunya",
			sub: "Skyline de Barcelona desde Montjuïc", desc: "Panorámica de la ciudad condal flotando sobre el Mediterráneo.",
			mechanic: "TERRAZA URBANA · 2 PLAT.",
			image: "res://backgrounds/barcelona.jpg", color: Color.fromHex("f4a261"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(350, 485, 220, 12),
				new Rect2(966, 485, 220, 12),
			],
		},
		{
			id: "sonia", name: "SONIA", location: "Zona Nocturna",
			sub: "Terraza Electrónica Neon Sky", desc: "Rooftop psicodélico de luces de neón y sintetizadores en las alturas.",
			mechanic: "1 PLATAFORMA DESLIZANTE",
			image: "res://backgrounds/sonia.png", color: Color.fromHex("ff4d6d"),
			main_stage: new Rect2(340, 600, 856, 28),
			platforms: [
				new Rect2(340, 600, 856, 28),
				new Rect2(658, 475, 220, 12),
			],
			moving: {
				1: { axis: "x", amp: 210, freq: 0.022, phase: 0 },
			},
		},
		{
			id: "delfin", name: "DELFÍN", location: "Mar Cantábrico",
			sub: "Laguna Flotante y Corrientes Marinas", desc: "Santuario acuático celestial donde saltan delfines sobre el abismo.",
			mechanic: "ISLA COMPACTA Y OLAS",
			image: "res://backgrounds/delfin.png", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(430, 600, 676, 28),
			platforms: [
				new Rect2(430, 600, 676, 28),
				new Rect2(240, 505, 180, 12),
				new Rect2(1116, 505, 180, 12),
			],
			moving: {
				1: { axis: "y", amp: 36, freq: 0.032, phase: 0, style: "wave" },
				2: { axis: "y", amp: 36, freq: 0.032, phase: Math.PI, style: "wave" },
			},
		},
		{
			id: "cacho", name: "CACHO", location: "Cordillera",
			sub: "Mirador del Cachopo de Oro", desc: "Terraza monumental con vistas panorámicas al atardecer asturiano.",
			mechanic: "ARENA AMPLIA · 4 PLAT.",
			image: "res://backgrounds/cacho.png", color: Color.fromHex("ff8c42"),
			main_stage: new Rect2(240, 600, 1056, 28),
			platforms: [
				new Rect2(240, 600, 1056, 28),
				new Rect2(350, 500, 200, 12),
				new Rect2(986, 500, 200, 12),
				new Rect2(638, 415, 260, 12),
				new Rect2(693, 315, 150, 12),
			],
		},
		{
			id: "la_rocica", name: "LA ROCICA", location: "Avilés",
			sub: "Estación Ferroviaria Flotante", desc: "Apeadero asturiano suspendido entre vías, andenes y catenarias.",
			mechanic: "VAGÓN FERROVIARIO MÓVIL",
			image: "res://backgrounds/la_rocica.jpg", color: Color.fromHex("00e5ff"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(330, 490, 185, 12),
				new Rect2(1021, 490, 185, 12),
				new Rect2(668, 390, 200, 12),
			],
			moving: {
				3: { axis: "x", amp: 220, freq: 0.025, phase: 0, style: "train" },
			},
		},
		{
			id: "las_vegas", name: "LAS VEGAS", location: "Asturias",
			sub: "Parque Europa y Pista de Corvera", desc: "Cancha flotante y pasarelas aéreas en el corazón de Corvera.",
			mechanic: "CANCHA ABIERTA · 2 PLAT.",
			image: "res://backgrounds/las_vegas.jpg", color: Color.fromHex("2ecc71"),
			main_stage: new Rect2(300, 600, 936, 28),
			platforms: [
				new Rect2(300, 600, 936, 28),
				new Rect2(350, 480, 180, 12),
				new Rect2(1006, 480, 180, 12),
			],
		},
		{
			id: "llaranes", name: "LLARANES", location: "Asturias",
			sub: "Poblado Obrero y Vías de Avilés", desc: "Barrio histórico entre cercanías y tejados industriales.",
			mechanic: "CERCANÍAS MÓVIL · 2 PLAT.",
			image: "res://backgrounds/llaranes.jpg", color: Color.fromHex("e63946"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(340, 505, 220, 12),
				new Rect2(700, 415, 210, 12),
			],
			moving: {
				2: { axis: "x", amp: 200, freq: 0.026, phase: 0, style: "train" },
			},
		},
		{
			id: "uniovi_ciencias", name: "FACULTAD DE CIENCIAS", location: "Oviedo",
			sub: "Universidad de Oviedo · Llamaquique", desc: "Templo de Física y Matemáticas suspendido sobre Oviedo.",
			mechanic: "CAMPUS CLÁSICO · 3 PLAT.",
			image: "res://backgrounds/uniovi_ciencias.jpg", color: Color.fromHex("3a86ff"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(360, 490, 200, 12),
				new Rect2(976, 490, 200, 12),
				new Rect2(648, 375, 240, 12),
			],
		},
		{
			id: "el_pozon", name: "EL POZÓN", location: "Asturias",
			sub: "Parque de El Pozón · Avilés", desc: "Alameda de chopos y canchas flotantes del sur avilesino.",
			mechanic: "ALAMEDA ALTA · 4 PLAT.",
			image: "res://backgrounds/el_pozon.jpg", color: Color.fromHex("2ecc71"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(330, 500, 195, 12),
				new Rect2(1011, 500, 195, 12),
				new Rect2(668, 405, 200, 12),
				new Rect2(688, 310, 160, 12),
			],
		},
		{
			id: "oviedo_bares", name: "ZONA DE BARES", location: "Oviedo",
			sub: "Calle Gascona · Bulevar de la Sidra", desc: "Noche de sidrerías, luces y duelos entre terrazas.",
			mechanic: "TERRAZAS · 3 PLAT.",
			image: "res://backgrounds/oviedo_bares.jpg", color: Color.fromHex("ffd166"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(340, 495, 210, 12),
				new Rect2(986, 495, 210, 12),
				new Rect2(668, 430, 200, 12),
			],
		},
		{
			id: "gran_via_madrid", name: "GRAN VÍA", location: "Madrid",
			sub: "Avenida de Callao y Edificio Carrión", desc: "Rascacielos iluminados y azoteas sobre el centro de Madrid.",
			mechanic: "RASCACIELOS · 2 MÓVILES",
			image: "res://backgrounds/gran_via_madrid.jpg", color: Color.fromHex("ff8c42"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(380, 455, 180, 12),
				new Rect2(976, 455, 180, 12),
				new Rect2(658, 360, 220, 12),
			],
			moving: {
				1: { axis: "y", amp: 70, freq: 0.025, phase: 0 },
				2: { axis: "y", amp: 70, freq: 0.025, phase: Math.PI },
			},
		},
		{
			id: "mondstadt", name: "MONDSTADT", location: "Teyvat",
			sub: "Ciudad de la Libertad · Genshin Impact", desc: "Ciudad amurallada rodeada por el Lago de Sidra y corrientes de Anemo.",
			mechanic: "VIENTO ANEMO · 3 PLAT.",
			wind: { amp: 0.55, freq: 0.014 },
			image: "res://backgrounds/mondstadt.jpg", color: Color.fromHex("4cc9f0"),
			main_stage: new Rect2(300, 600, 936, 28),
			platforms: [
				new Rect2(300, 600, 936, 28),
				new Rect2(350, 480, 190, 12),
				new Rect2(996, 480, 190, 12),
				new Rect2(668, 370, 200, 12),
			],
		},
		{
			id: "dio_escaleras", name: "MANSIÓN DE DIO", location: "El Cairo",
			sub: "Escaleras de DIO · Stardust Crusaders", desc: "Escalinata maldita donde el tiempo se detiene a cada peldaño.",
			mechanic: "ESCALINATA · 3 PLAT.",
			image: "res://backgrounds/dio_escaleras.jpg", color: Color.fromHex("b5179e"),
			main_stage: new Rect2(310, 600, 916, 28),
			platforms: [
				new Rect2(310, 600, 916, 28),
				new Rect2(350, 515, 190, 12),
				new Rect2(668, 435, 200, 12),
				new Rect2(996, 355, 200, 12),
			],
		},
		{
			id: "placeholder_21", name: "ESCENARIO 21", location: "Próximamente",
			sub: "Ranura Reservada", desc: "Espacio reservado para un futuro escenario.",
			mechanic: "PLACEHOLDER",
			placeholder: true,
			image: "", color: Color.fromHex("6b7a8c"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(420, 480, 200, 12),
				new Rect2(916, 480, 200, 12),
			],
		},
		{
			id: "placeholder_22", name: "ESCENARIO 22", location: "Próximamente",
			sub: "Ranura Reservada", desc: "Espacio reservado para un futuro escenario.",
			mechanic: "PLACEHOLDER",
			placeholder: true,
			image: "", color: Color.fromHex("6b7a8c"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(420, 480, 200, 12),
				new Rect2(916, 480, 200, 12),
			],
		},
		{
			id: "placeholder_23", name: "ESCENARIO 23", location: "Próximamente",
			sub: "Ranura Reservada", desc: "Espacio reservado para un futuro escenario.",
			mechanic: "PLACEHOLDER",
			placeholder: true,
			image: "", color: Color.fromHex("6b7a8c"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(420, 480, 200, 12),
				new Rect2(916, 480, 200, 12),
			],
		},
		{
			id: "placeholder_24", name: "ESCENARIO 24", location: "Próximamente",
			sub: "Ranura Reservada", desc: "Espacio reservado para un futuro escenario.",
			mechanic: "PLACEHOLDER",
			placeholder: true,
			image: "", color: Color.fromHex("6b7a8c"),
			main_stage: new Rect2(320, 600, 896, 28),
			platforms: [
				new Rect2(320, 600, 896, 28),
				new Rect2(420, 480, 200, 12),
				new Rect2(916, 480, 200, 12),
			],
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

	static create_active_platforms(stage, tick = 0) {
		const moving = stage?.moving || {};
		const list = (stage?.platforms || []).map((r, idx) => {
			const clone = new Rect2(r.position.x, r.position.y, r.size.x, r.size.y);
			clone._baseX = r.position.x;
			clone._baseY = r.position.y;
			clone._prevY = r.position.y;
			clone._dx = 0.0;
			clone._dy = 0.0;
			clone._move = moving[idx] || null;
			return clone;
		});
		if (tick > 0) StageData.update_platforms(list, tick);
		return list;
	}

	static update_platforms(platforms, tick) {
		for (const r of platforms) {
			const oldX = r.position.x;
			const oldY = r.position.y;
			r._prevY = oldY;
			const mv = r._move;
			if (!mv) {
				r._dx = 0.0;
				r._dy = 0.0;
				continue;
			}
			const offset = Math.sin(tick * Number(mv.freq ?? 0.025) + Number(mv.phase ?? 0)) * Number(mv.amp ?? 0);
			const newX = mv.axis === "x" ? r._baseX + offset : r._baseX;
			const newY = mv.axis === "y" ? r._baseY + offset : r._baseY;
			r._dx = newX - oldX;
			r._dy = newY - oldY;
			r.position.x = newX;
			r.position.y = newY;
		}
	}

	static compute_wind(stage, tick) {
		const w = stage?.wind;
		if (!w) return 0.0;
		return Math.sin(tick * Number(w.freq ?? 0.015)) * Number(w.amp ?? 0.65);
	}
}

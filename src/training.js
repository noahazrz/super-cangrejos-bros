// Modo entrenamiento. Para añadir una opción nueva basta con otra entrada en
// TRAINING_OPTIONS: el panel y los atajos (teclas 1-9) se generan solos.
export const TRAINING_DUMMY = ["QUIETO", "SALTANDO", "CPU"];

export const TRAINING_OPTIONS = [
	{
		label: "MUÑECO",
		value: (a) => TRAINING_DUMMY[a.training_cfg.dummy],
		run: (a) => { a.training_cfg.dummy = (a.training_cfg.dummy + 1) % TRAINING_DUMMY.length; },
	},
	{
		label: "ULTI INFINITA",
		value: (a) => (a.training_cfg.infinite_ult ? "SÍ" : "NO"),
		run: (a) => { a.training_cfg.infinite_ult = !a.training_cfg.infinite_ult; },
	},
	{
		label: "HITBOXES",
		value: (a) => (a.debug_boxes ? "SÍ" : "NO"),
		run: (a) => { a.debug_boxes = !a.debug_boxes; a._save_settings(); },
	},
	{
		label: "REINICIAR",
		value: () => "↺",
		run: (a) => { a._start_fight(); },
	},
];

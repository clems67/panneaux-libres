export type HistoryEntry = {
	id: number;
	created_at: string;
	panneaux_id: number;
	status: boolean;
};

export type Panneau = {
	id: string | number;
	description: string | null;
};

export type PanneauxResponse = {
	panneaux?: Panneau[];
};

export type PanneauxHistoryResponse = {
	history?: HistoryEntry[];
};

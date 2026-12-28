import type { LineString, MultiLineString, Point } from 'geojson';

export type EntryGeometry = Point | LineString | MultiLineString;

export interface Account {
	id: number;
	username: string;
	displayName: string;
}

export interface EntrySummary {
	id: number;
	username: string;
	title: string;
	/** How the date reads to a person, such as "Summer 1994". */
	dateText: string;
	hidden: boolean;
	geometry: EntryGeometry;
}

export interface EntryLink {
	url: string;
	imageUrl: string | null;
	caption: string;
}

export interface Entry extends EntrySummary {
	author: string;
	/** Rendered from markdown, with any raw HTML escaped. */
	html: string;
	links: EntryLink[];
}

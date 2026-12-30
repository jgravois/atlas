import type { LineString, MultiLineString, Point, Polygon } from 'geojson';

export type EntryGeometry = Point | LineString | MultiLineString | Polygon;

export interface EntrySummary {
	id: number;
	/** Its own title, or else its date. */
	title: string;
	/** How the date reads to a person, such as "Summer 1994". Null if it is already the title. */
	dateText: string | null;
	hidden: boolean;
	tags: string[];
	geometry: EntryGeometry;
	/** In meters. Makes a point into a circle. */
	radius: number | null;
}

export interface EntryLink {
	url: string;
	imageUrl: string | null;
	caption: string;
}

export interface Entry extends EntrySummary {
	/** Rendered from markdown, with any raw HTML escaped. */
	html: string;
	links: EntryLink[];
}

/** What the author fills in. */
export interface EntryValues {
	title: string;
	body: string;
	startsOn: string;
	endsOn: string;
	dateLabel: string | null;
	geometry: EntryGeometry;
	radius: number | null;
	hidden: boolean;
	tags: string[];
	links: EntryLink[];
}

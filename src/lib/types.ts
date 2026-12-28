import type { LineString, MultiLineString, Point } from 'geojson';

export type EntryGeometry = Point | LineString | MultiLineString;

export interface EntrySummary {
	id: number;
	/** Its own title, or else its date. */
	title: string;
	/** How the date reads to a person, such as "Summer 1994". Null if it is already the title. */
	dateText: string | null;
	hidden: boolean;
	geometry: EntryGeometry;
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

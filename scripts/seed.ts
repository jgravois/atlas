// Fills an empty database with made-up entries, for development.
import { openDb } from '../src/lib/server/db.ts';

const path = process.env.DATABASE_PATH ?? 'data/atlas.db';
const db = openDb(path);

if (db.prepare('SELECT 1 FROM entry LIMIT 1').get()) {
	console.error(`${path} already has data, so nothing was added.`);
	process.exit(1);
}

/** A rough, invented loop. Real routes will come from imported files. */
function loop(lng: number, lat: number, size: number): number[][] {
	return Array.from({ length: 121 }, (_, i) => {
		const angle = (i / 120) * 2 * Math.PI;
		const radius = size * (1 + 0.1 * Math.sin(3 * angle) + 0.05 * Math.sin(7 * angle));
		return [
			Number((lng + (radius * Math.cos(angle)) / Math.cos((lat * Math.PI) / 180)).toFixed(5)),
			Number((lat + radius * Math.sin(angle)).toFixed(5))
		];
	});
}

const entries = [
	{
		title: 'A lap of the crater',
		tags: ['oregon', 'by bike'],
		startsOn: '2018-08-11',
		body: `Started before seven to beat the traffic. The road never stays level for long, and every gap in the trees puts the lake back in front of you, *bluer than it was the last time*.

Things to remember:

- the couple selling peaches at the overlook
- running out of water with two climbs to go
- how quiet it was on the north side

> You said it was flat.`,
		geometry: { type: 'LineString', coordinates: loop(-122.108, 42.944, 0.052) },
		links: [
			{
				url: 'https://example.com/crater-album',
				imageUrl: 'https://picsum.photos/seed/atlas-crater/1000/640',
				caption: 'Album from the ride'
			}
		]
	},
	{
		title: 'The apartment with the blue door',
		tags: ['city life'],
		startsOn: '1994-06-01',
		endsOn: '1994-08-31',
		dateLabel: 'Summer 1994',
		body: `I can't remember the street name, only that it was steep and that the tram bell woke us up.

Someone downstairs practiced the same song on the accordion all summer and never got past the second verse.`,
		geometry: { type: 'Point', coordinates: [-9.1295, 38.7118] }
	},
	{
		title: 'Watching ships climb',
		tags: ['by boat'],
		startsOn: '2020-03-02',
		endsOn: '2020-03-09',
		body: `A ship the size of a neighborhood went up like it was in a bathtub. We stayed for four of them.`,
		geometry: { type: 'Point', coordinates: [-79.5903, 8.9969] },
		links: [{ url: 'https://example.com/canal-album', caption: 'Canal photos' }]
	},
	{
		title: 'Rain at the temple',
		tags: ['japan', 'city life'],
		startsOn: '2011-11-01',
		endsOn: '2011-11-30',
		dateLabel: 'November 2011',
		body: `Everyone else left when it started raining. **Best hour of the trip.**`,
		geometry: { type: 'Point', coordinates: [135.785, 34.9949] }
	},
	{
		startsOn: '1999-03-01',
		endsOn: '1999-05-31',
		dateLabel: 'Spring 1999',
		body: `Somewhere in these hills we lost the trail and found a better one. I couldn't tell you which valley.`,
		geometry: { type: 'Point', coordinates: [-4.2, 57.1] },
		radius: 30_000
	},
	{
		startsOn: '2016-06-18',
		body: `Walked every street in the old town, some of them twice.`,
		geometry: {
			type: 'Polygon',
			coordinates: [
				[
					[18.1063, 42.6421],
					[18.1069, 42.6396],
					[18.1108, 42.6392],
					[18.1119, 42.6411],
					[18.1093, 42.6428],
					[18.1063, 42.6421]
				]
			]
		}
	},
	{
		title: 'A hidden entry',
		tags: ['secret'],
		startsOn: '2015-05-05',
		body: `If you can read this without logging in, something is broken.`,
		geometry: { type: 'Point', coordinates: [2.3522, 48.8566] },
		hidden: true
	}
];

const insertEntry = db.prepare(
	`INSERT INTO entry (title, body, starts_on, ends_on, date_label, geometry, radius, hidden)
	VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
);
const insertLink = db.prepare(
	'INSERT INTO entry_link (entry_id, position, url, image_url, caption) VALUES (?, ?, ?, ?, ?)'
);
const insertTag = db.prepare('INSERT INTO entry_tag (entry_id, name) VALUES (?, ?)');

for (const entry of entries) {
	const { lastInsertRowid } = insertEntry.run(
		entry.title ?? '',
		entry.body,
		entry.startsOn,
		entry.endsOn ?? entry.startsOn,
		entry.dateLabel ?? null,
		JSON.stringify(entry.geometry),
		entry.radius ?? null,
		entry.hidden ? 1 : 0
	);
	entry.links?.forEach((link, i) =>
		insertLink.run(lastInsertRowid, i, link.url, link.imageUrl ?? null, link.caption)
	);
	entry.tags?.forEach((tag) => insertTag.run(lastInsertRowid, tag));
}

console.log(`Added ${entries.length} sample entries to ${path}.`);

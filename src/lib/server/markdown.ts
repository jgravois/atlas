import MarkdownIt from 'markdown-it';

// Raw HTML stays off, so text pasted from elsewhere can't run code on the site.
const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

export function renderMarkdown(source: string): string {
	return md.render(source);
}

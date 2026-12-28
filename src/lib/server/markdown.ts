import MarkdownIt from 'markdown-it';

// Raw HTML stays off: entries are shown to the public and may come from other accounts.
const md = new MarkdownIt({ html: false, linkify: true, typographer: true });

export function renderMarkdown(source: string): string {
	return md.render(source);
}

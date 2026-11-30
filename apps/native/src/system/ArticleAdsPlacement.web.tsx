import React, {useEffect, useRef} from 'react';

type Props = {
	position: 'top' | 'bottom';
	code: string | null;
	adUnitId: string | null;
};

const allowedTags = new Set(['DIV', 'INS', 'P', 'SPAN']);
const allowedAttributes = new Set([
	'class',
	'data-ad-client',
	'data-ad-format',
	'data-ad-layout',
	'data-ad-layout-key',
	'data-ad-slot',
	'data-full-width-responsive',
	'style',
]);
const allowedInlineAdScript = /^\s*\(\s*adsbygoogle\s*=\s*window\.adsbygoogle\s*\|\|\s*\[\]\s*\)\.push\(\s*[{]\s*[}]\s*\)\s*;?\s*$/;
const loadedGoogleScripts = new Set<string>();

function isGoogleScriptSource(source: string): boolean {
	try {
		const url = new URL(source, window.location.href);
		const host = url.hostname.toLowerCase();
		return (
			url.protocol === 'https:' &&
			(host === 'googlesyndication.com' ||
				host.endsWith('.googlesyndication.com') ||
				host === 'securepubads.g.doubleclick.net' ||
				host === 'www.googletagservices.com')
		);
	} catch {
		return false;
	}
}

function appendScript(source: HTMLScriptElement, parent: Node): void {
	const src = source.getAttribute('src');
	if (src) {
		if (!isGoogleScriptSource(src)) return;
		const url = new URL(src, window.location.href).href;
		if (loadedGoogleScripts.has(url)) return;
		loadedGoogleScripts.add(url);
		const script = document.createElement('script');
		script.src = url;
		script.async = true;
		script.crossOrigin = 'anonymous';
		script.addEventListener('error', () => loadedGoogleScripts.delete(url), {once: true});
		document.head.appendChild(script);
		return;
	}

	const content = source.textContent.trim();
	if (!allowedInlineAdScript.test(content)) return;
	const script = document.createElement('script');
	script.textContent = content;
	parent.appendChild(script);
}

function appendSafeNode(source: Node, parent: Node): void {
	if (source.nodeType === Node.TEXT_NODE) {
		parent.appendChild(document.createTextNode(source.textContent ?? ''));
		return;
	}

	if (!(source instanceof Element)) return;
	if (source.tagName === 'SCRIPT') {
		appendScript(source as HTMLScriptElement, parent);
		return;
	}
	if (!allowedTags.has(source.tagName)) return;

	const element = document.createElement(source.tagName.toLowerCase());
	for (const attribute of Array.from(source.attributes)) {
		const name = attribute.name.toLowerCase();
		if (!allowedAttributes.has(name)) continue;
		if (name === 'style' && /url\s*\(|expression\s*\(|@import|javascript:/i.test(attribute.value)) continue;
		element.setAttribute(name, attribute.value);
	}
	parent.appendChild(element);
	for (const child of Array.from(source.childNodes)) appendSafeNode(child, element);
}

function appendSnippet(root: HTMLDivElement, code: string): void {
	const template = document.createElement('template');
	template.innerHTML = code;
	for (const child of Array.from(template.content.childNodes)) appendSafeNode(child, root);
}

export function ArticleAdsPlacement({position, code}: Props) {
	const ref = useRef<HTMLDivElement>(null);
	const snippet = code?.trim() ?? '';

	useEffect(() => {
		const root = ref.current;
		if (!root || !snippet) return;

		appendSnippet(root, snippet);
		return () => root.replaceChildren();
	}, [snippet]);

	if (!snippet) return null;

	return React.createElement('div', {
		ref,
		'aria-label': `Article ${position} advertisement`,
		style: {
			width: '100%',
			display: 'flex',
			justifyContent: 'center',
			marginTop: position === 'bottom' ? 12 : 0,
			marginBottom: position === 'top' ? 12 : 0,
		},
	});
}

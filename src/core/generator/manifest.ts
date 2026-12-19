import { extractManifestDevices } from "../manifest";

export interface GenerateStoryManifestOptions {
	readonly devices?: readonly string[];
}

const escapeXmlAttr = (value: string): string =>
	value
		.replace(/&/g, "&amp;")
		.replace(/"/g, "&quot;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;");

const buildProductLines = (
	deviceIds: readonly string[],
	itemIndent: string,
): string =>
	deviceIds
		.map((id) => `${itemIndent}<iq:product id="${escapeXmlAttr(id)}"/>`)
		.join("\n");

export const mergeProductsIntoManifest = (
	manifestXml: string,
	extraDevices: readonly string[],
): string => {
	const existing = new Set(extractManifestDevices(manifestXml));
	const toAdd: string[] = [];
	const seen = new Set<string>();

	for (const raw of extraDevices) {
		const id = raw.trim();
		if (id && !existing.has(id) && !seen.has(id)) {
			seen.add(id);
			toAdd.push(id);
		}
	}

	if (toAdd.length === 0) {
		return manifestXml;
	}

	let matchedProducts = false;
	const withOpenClose = manifestXml.replace(
		/(<!--[\s\S]*?-->)|(<iq:products\b[^>]*>([\s\S]*?)([ \t]*)<\/iq:products>)/g,
		(
			fullMatch,
			comment: string | undefined,
			productsBlock: string | undefined,
			inner: string | undefined,
			closeIndent: string | undefined,
		) => {
			if (
				comment !== undefined ||
				productsBlock === undefined ||
				matchedProducts
			) {
				return fullMatch;
			}
			matchedProducts = true;

			const openTagEnd = productsBlock.indexOf(">") + 1;
			const openTag = productsBlock.slice(0, openTagEnd);
			const indent = `${closeIndent ?? ""}    `;
			const additions = buildProductLines(toAdd, indent);
			const body = inner ?? "";

			const leadingNewline = body.length === 0 ? "\n" : "";
			const separator = body.length === 0 || body.endsWith("\n") ? "" : "\n";
			return `${openTag}${leadingNewline}${body}${separator}${additions}\n${closeIndent ?? ""}</iq:products>`;
		},
	);

	if (matchedProducts) {
		return withOpenClose;
	}

	let matchedSelfClosing = false;
	const withExpanded = manifestXml.replace(
		/(<!--[\s\S]*?-->)|(([ \t]*)<iq:products\b[^>]*\/>)/g,
		(
			fullMatch,
			comment: string | undefined,
			tagBlock: string | undefined,
			lineIndent: string | undefined,
		) => {
			if (
				comment !== undefined ||
				tagBlock === undefined ||
				matchedSelfClosing
			) {
				return fullMatch;
			}
			matchedSelfClosing = true;

			const baseIndent = lineIndent ?? "";
			const additions = buildProductLines(toAdd, `${baseIndent}    `);
			return `${baseIndent}<iq:products>\n${additions}\n${baseIndent}</iq:products>`;
		},
	);

	if (matchedSelfClosing) {
		return withExpanded;
	}

	let matchedAppClose = false;
	const withInserted = manifestXml.replace(
		/(<!--[\s\S]*?-->)|(([ \t]*)<\/iq:application>)/g,
		(
			fullMatch,
			comment: string | undefined,
			closeBlock: string | undefined,
			appIndent: string | undefined,
		) => {
			if (
				comment !== undefined ||
				closeBlock === undefined ||
				matchedAppClose
			) {
				return fullMatch;
			}
			matchedAppClose = true;

			const baseIndent = appIndent ?? "";
			const blockIndent = `${baseIndent}    `;
			const additions = buildProductLines(toAdd, `${blockIndent}    `);
			return `${blockIndent}<iq:products>\n${additions}\n${blockIndent}</iq:products>\n${baseIndent}</iq:application>`;
		},
	);

	if (!matchedAppClose) {
		throw new Error(
			`[monkey-story] Could not find <iq:products> or </iq:application> in manifest.xml.`,
		);
	}

	return withInserted;
};

export const generateStoryManifest = (
	originalXml: string,
	options: GenerateStoryManifestOptions = {},
): string => {
	let matchedAppTag = false;
	let hasEntryAttr = false;

	const rewritten = originalXml.replace(
		/(<!--[\s\S]*?-->)|(<iq:application\b[^>]*>)/g,
		(fullMatch, comment: string | undefined, appTag: string | undefined) => {
			if (comment !== undefined || appTag === undefined || matchedAppTag) {
				return fullMatch;
			}
			matchedAppTag = true;

			if (!/\bentry="[^"]*"/.test(appTag)) {
				return appTag;
			}
			hasEntryAttr = true;

			let nextTag = appTag.replace(/\bentry="[^"]*"/, 'entry="MonkeyStoryApp"');
			if (/\btype="[^"]*"/.test(nextTag)) {
				nextTag = nextTag.replace(/\btype="[^"]*"/, 'type="watch-app"');
			} else {
				nextTag = nextTag.replace(/>$/, ' type="watch-app">');
			}
			return nextTag;
		},
	);

	if (!matchedAppTag) {
		throw new Error(
			`[monkey-story] Could not find <iq:application> element in manifest.xml.`,
		);
	}
	if (!hasEntryAttr) {
		throw new Error(
			`[monkey-story] Could not find "entry" attribute on <iq:application> in manifest.xml.`,
		);
	}

	return options.devices && options.devices.length > 0
		? mergeProductsIntoManifest(rewritten, options.devices)
		: rewritten;
};

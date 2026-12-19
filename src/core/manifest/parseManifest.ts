import fs from "node:fs";

const XML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const PRODUCT_TAG_RE = /<iq:product\b[^>]*\bid="([^"]+)"[^>]*\/?>/g;

export const extractManifestDevices = (
	manifestXml: string,
): readonly string[] => {
	const withoutComments = manifestXml.replace(XML_COMMENT_RE, "");
	const seen = new Set<string>();
	const devices: string[] = [];

	for (const match of withoutComments.matchAll(PRODUCT_TAG_RE)) {
		const id = match[1]?.trim();
		if (id && !seen.has(id)) {
			seen.add(id);
			devices.push(id);
		}
	}

	return devices;
};

export const parseManifestDevices = (
	manifestXml: string,
): readonly string[] => {
	const devices = extractManifestDevices(manifestXml);
	if (devices.length === 0) {
		throw new Error(
			`[monkey-story] No <iq:product id="..."> entries found in manifest.xml.`,
		);
	}
	return devices;
};

export const readManifestDevices = (
	manifestPath: string,
): readonly string[] => {
	if (!fs.existsSync(manifestPath)) {
		throw new Error(
			`[monkey-story] manifest.xml not found at "${manifestPath}".`,
		);
	}
	return parseManifestDevices(fs.readFileSync(manifestPath, "utf-8"));
};

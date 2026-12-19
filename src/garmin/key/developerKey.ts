import { generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const EPHEMERAL_KEY_FILENAME = "developer_key.der";

const createRsa4096DerKey = (): Buffer => {
	const { privateKey } = generateKeyPairSync("rsa", {
		modulusLength: 4096,
		publicKeyEncoding: { type: "spki", format: "der" },
		privateKeyEncoding: { type: "pkcs8", format: "der" },
	});
	return privateKey;
};

export interface ResolvedKey {
	readonly keyPath: string;
	readonly generated: boolean;
}

export const ensureDeveloperKey = (
	explicitKey: string | undefined,
	outDirFullPath: string,
): ResolvedKey => {
	if (explicitKey) {
		return { keyPath: explicitKey, generated: false };
	}

	const cachedKeyPath = path.join(outDirFullPath, EPHEMERAL_KEY_FILENAME);
	if (fs.existsSync(cachedKeyPath)) {
		return { keyPath: cachedKeyPath, generated: false };
	}

	fs.mkdirSync(outDirFullPath, { recursive: true });
	fs.writeFileSync(cachedKeyPath, createRsa4096DerKey());
	return { keyPath: cachedKeyPath, generated: true };
};

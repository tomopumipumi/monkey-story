import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME_TYPES: Readonly<Record<string, string>> = {
	".html": "text/html; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".svg": "image/svg+xml",
	".css": "text/css; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
};

export interface ServeDirectoryOptions {
	readonly host?: string;
	readonly port?: number;
	readonly fallbackToRandomPort?: boolean;
}

export interface RunningStaticServer {
	readonly url: string;
	readonly port: number;
	readonly close: () => Promise<void>;
	readonly waitUntilClosed: () => Promise<void>;
}

const resolveSafeFilePath = (
	rootDir: string,
	rawUrl: string | undefined,
): string | null => {
	let pathname: string;
	try {
		pathname = decodeURIComponent(
			new URL(rawUrl ?? "/", "http://localhost").pathname,
		);
	} catch {
		return null;
	}

	const normalizedRel =
		pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
	const fullPath = path.resolve(rootDir, normalizedRel);
	const relative = path.relative(rootDir, fullPath);

	if (relative.startsWith("..") || path.isAbsolute(relative)) {
		return null;
	}

	return fullPath;
};

const handleRequest =
	(rootDir: string) =>
	(req: http.IncomingMessage, res: http.ServerResponse): void => {
		if (req.method !== "GET" && req.method !== "HEAD") {
			res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
			res.end("Method Not Allowed");
			return;
		}

		const targetPath = resolveSafeFilePath(rootDir, req.url);
		if (!targetPath) {
			res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
			res.end("Bad Request");
			return;
		}

		const filePath =
			fs.existsSync(targetPath) && fs.statSync(targetPath).isDirectory()
				? path.join(targetPath, "index.html")
				: targetPath;

		if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
			res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
			res.end("Not Found");
			return;
		}

		const ext = path.extname(filePath).toLowerCase();
		const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

		res.writeHead(200, {
			"Content-Type": contentType,
			"Cache-Control": "no-store",
		});

		if (req.method === "HEAD") {
			res.end();
			return;
		}

		fs.createReadStream(filePath).pipe(res);
	};

const listenOnPort = (
	server: http.Server,
	host: string,
	port: number,
): Promise<number> =>
	new Promise((resolve, reject) => {
		const onError = (err: NodeJS.ErrnoException): void => {
			server.off("listening", onListening);
			reject(err);
		};
		const onListening = (): void => {
			server.off("error", onError);
			const address = server.address();
			if (!address || typeof address === "string") {
				reject(new Error("[monkey-story] Failed to determine server port."));
				return;
			}
			resolve(address.port);
		};

		server.once("error", onError);
		server.once("listening", onListening);
		server.listen(port, host);
	});

export const serveDirectory = async (
	directory: string,
	options: ServeDirectoryOptions = {},
): Promise<RunningStaticServer> => {
	const rootDir = path.resolve(directory);
	const host = options.host ?? "0.0.0.0";
	const requestedPort = options.port ?? 4173;
	const server = http.createServer(handleRequest(rootDir));

	let boundPort: number;
	try {
		boundPort = await listenOnPort(server, host, requestedPort);
	} catch (err) {
		const code = (err as NodeJS.ErrnoException).code;
		if (
			code === "EADDRINUSE" &&
			options.fallbackToRandomPort !== false &&
			requestedPort !== 0
		) {
			boundPort = await listenOnPort(server, host, 0);
		} else {
			throw err;
		}
	}

	const url = `http://localhost:${boundPort}/`;

	const close = (): Promise<void> =>
		new Promise((resolve) => {
			server.close(() => resolve());
		});

	const waitUntilClosed = (): Promise<void> =>
		new Promise((resolve) => {
			const shutdown = (): void => {
				process.off("SIGINT", shutdown);
				process.off("SIGTERM", shutdown);
				console.log("\n[monkey-story] Stopping report server...");
				void close().finally(resolve);
			};
			process.once("SIGINT", shutdown);
			process.once("SIGTERM", shutdown);
		});

	return { url, port: boundPort, close, waitUntilClosed };
};

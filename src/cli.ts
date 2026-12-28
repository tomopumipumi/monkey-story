import {
	runAiContextCommand,
	runBuild,
	runCapture,
	runDev,
	runGenerate,
	runSchemaCommand,
} from "./commands";
import type { CaptureDisplayMode } from "./config";

interface ParsedArgs {
	readonly command?: string;
	readonly positionals: readonly string[];
	readonly device?: string;
	readonly devices: readonly string[];
	readonly developerKey?: string;
	readonly out?: string;
	readonly display?: string;
	readonly headless: boolean;
	readonly delay?: string;
	readonly settle?: string;
	readonly timeout?: string;
	readonly sdkBinDir?: string;
	readonly captureCommand?: string;
	readonly noStartSimulator: boolean;
	readonly open: boolean;
	readonly port?: string;
	readonly serve: boolean;
	readonly noSource: boolean;
	readonly keepAnnotations: boolean;
	readonly pathOnly: boolean;
}

type StringFlagKey =
	| "device"
	| "developerKey"
	| "out"
	| "display"
	| "delay"
	| "settle"
	| "timeout"
	| "sdkBinDir"
	| "captureCommand"
	| "port";

type BooleanFlagKey =
	| "noStartSimulator"
	| "open"
	| "serve"
	| "headless"
	| "noSource"
	| "keepAnnotations"
	| "pathOnly";

type CommandHandler = (args: ParsedArgs) => Promise<unknown>;

declare const __MONKEY_STORY_VERSION__: string | undefined;

const VERSION =
	typeof __MONKEY_STORY_VERSION__ === "string"
		? __MONKEY_STORY_VERSION__
		: "0.0.0-dev";

const HELP_TEXT = `monkey-story - Story for Garmin Connect IQ (Monkey C)

Usage:
  monkey-story dev [options]        Start simulator, build & watch stories
  monkey-story build [options]      Build standalone .prg for sideloading
  monkey-story generate [options]   Generate .monkey-story/ files only
  monkey-story capture [options]    Capture stories across manifest devices & build HTML report
  monkey-story ai-context [options] Print bundled AI context reference (llms-full.md)
  monkey-story schema [name] [opts] Print bundled JSON Schema (config | annotations)

Options:
  -d, --device <id>                 Target Garmin device ID (e.g. venu3)
  -y, --key <path>                  Path to Garmin developer key (.der)
  -o, --out <path>                  Output path (build .prg / capture report dir / ai-context / schema)
  --path                            Print resolved file path instead of content (ai-context / schema)
  -v, --version                     Show version
  -h, --help                        Show help

Capture Options:
  --devices <ids>                   Comma-separated device IDs to capture (repeatable)
  --delay <ms>                      Wait time after story ready before advancing (default: 900)
  --settle <ms>                     Wait time after render before emitting ready (default: 250)
  --timeout <ms>                    Max total wait time per device in ms (default: stall detection)
  --sdk <dir>                       Override Connect IQ SDK bin directory
  --capture-cmd <cmd>               Custom screenshot command ({output} = PNG path)
  --no-start-simulator              Do not auto-launch connectiq simulator
  --open                            Open generated HTML report in browser
  --serve                           Serve generated report over local HTTP server
  -p, --port <port>                 Port for --serve (default: 4173)
  --display <mode>                  Linux display mode: auto | gui | xvfb (default: auto)
  --headless                        Shorthand for --display xvfb (Linux headless capture)
  --no-source                       Omit .stories.mc source code from the generated HTML report
  --keep-annotations                Preserve existing annotations.json in the report directory`;

const VALUE_FLAGS = {
	"--device": "device",
	"-d": "device",
	"--key": "developerKey",
	"-y": "developerKey",
	"--out": "out",
	"-o": "out",
	"--display": "display",
	"--delay": "delay",
	"--settle": "settle",
	"--timeout": "timeout",
	"--sdk": "sdkBinDir",
	"--capture-cmd": "captureCommand",
	"--port": "port",
	"-p": "port",
} as const satisfies Record<string, StringFlagKey>;

const BOOLEAN_FLAGS = {
	"--no-start-simulator": "noStartSimulator",
	"--open": "open",
	"--serve": "serve",
	"--headless": "headless",
	"--no-source": "noSource",
	"--keep-annotations": "keepAnnotations",
	"--path": "pathOnly",
} as const satisfies Record<string, BooleanFlagKey>;

const isValueFlag = (token: string): token is keyof typeof VALUE_FLAGS =>
	Object.hasOwn(VALUE_FLAGS, token);

const isBooleanFlag = (token: string): token is keyof typeof BOOLEAN_FLAGS =>
	Object.hasOwn(BOOLEAN_FLAGS, token);

const splitInlineOption = (
	token: string,
): { readonly flag: string; readonly inlineValue?: string } => {
	if (!token.startsWith("--")) {
		return { flag: token };
	}
	const eqIndex = token.indexOf("=");
	if (eqIndex === -1) {
		return { flag: token };
	}
	return {
		flag: token.slice(0, eqIndex),
		inlineValue: token.slice(eqIndex + 1),
	};
};

const consumeFlagValue = (
	flag: string,
	inlineValue: string | undefined,
	rest: readonly string[],
): { readonly value: string; readonly remaining: readonly string[] } => {
	if (inlineValue !== undefined) {
		if (inlineValue.length === 0) {
			throw new Error(`[monkey-story] Missing value for flag "${flag}".`);
		}
		return { value: inlineValue, remaining: rest };
	}

	const [value, ...remaining] = rest;
	if (value === undefined || value.startsWith("-")) {
		throw new Error(`[monkey-story] Missing value for flag "${flag}".`);
	}
	return { value, remaining };
};

const parsePositiveInt = (
	raw: string | undefined,
	flagName: string,
): number | undefined => {
	if (raw === undefined) return undefined;
	const value = Number(raw);
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(
			`[monkey-story] Invalid value for ${flagName}: "${raw}". Expected a positive number (ms).`,
		);
	}
	return Math.round(value);
};

const parseTokens = (
	tokens: readonly string[],
	acc: ParsedArgs,
): ParsedArgs => {
	const [head, ...rest] = tokens;
	if (head === undefined) return acc;

	const { flag, inlineValue } = splitInlineOption(head);

	if (flag === "--devices") {
		const { value, remaining } = consumeFlagValue(flag, inlineValue, rest);
		return parseTokens(remaining, {
			...acc,
			devices: [...acc.devices, value],
		});
	}

	if (isValueFlag(flag)) {
		const { value, remaining } = consumeFlagValue(flag, inlineValue, rest);
		const key = VALUE_FLAGS[flag];
		return parseTokens(remaining, { ...acc, [key]: value });
	}

	if (isBooleanFlag(flag)) {
		if (inlineValue !== undefined) {
			throw new Error(`[monkey-story] Flag "${flag}" does not accept a value.`);
		}
		const key = BOOLEAN_FLAGS[flag];
		return parseTokens(rest, { ...acc, [key]: true });
	}

	if (flag === "--version" || flag === "-v") {
		if (inlineValue !== undefined) {
			throw new Error(`[monkey-story] Flag "${flag}" does not accept a value.`);
		}
		return parseTokens(rest, { ...acc, command: "version" });
	}

	if (flag === "--help" || flag === "-h") {
		if (inlineValue !== undefined) {
			throw new Error(`[monkey-story] Flag "${flag}" does not accept a value.`);
		}
		return parseTokens(rest, { ...acc, command: "help" });
	}

	if (head.startsWith("-")) {
		throw new Error(
			`[monkey-story] Unknown option "${head}". Run "monkey-story --help" for usage.`,
		);
	}

	if (acc.command === undefined) {
		return parseTokens(rest, { ...acc, command: head });
	}

	return parseTokens(rest, {
		...acc,
		positionals: [...acc.positionals, head],
	});
};

const parseArgs = (argv: readonly string[]): ParsedArgs =>
	parseTokens(argv, {
		positionals: [],
		devices: [],
		noStartSimulator: false,
		open: false,
		serve: false,
		headless: false,
		noSource: false,
		keepAnnotations: false,
		pathOnly: false,
	});

const parseDisplayMode = (
	raw: string | undefined,
	headless: boolean,
): CaptureDisplayMode | undefined => {
	if (raw !== undefined && raw !== "auto" && raw !== "gui" && raw !== "xvfb") {
		throw new Error(
			`[monkey-story] Invalid value for --display: "${raw}". Expected "auto", "gui", or "xvfb".`,
		);
	}
	if (headless && raw !== undefined && raw !== "xvfb") {
		throw new Error(
			`[monkey-story] Cannot combine "--headless" with "--display ${raw}".`,
		);
	}
	if (headless) return "xvfb";
	return raw;
};

const assertNoExtraPositionals = (
	positionals: readonly string[],
	maxCount: number,
): void => {
	if (positionals.length > maxCount) {
		throw new Error(
			`[monkey-story] Unexpected argument "${positionals[maxCount]}". Run "monkey-story --help" for usage.`,
		);
	}
};

const handleHelp: CommandHandler = async () => {
	console.log(HELP_TEXT);
};

const handleVersion: CommandHandler = async () => {
	console.log(VERSION);
};

const handleCapture: CommandHandler = async (args) => {
	const devices =
		args.device !== undefined ? [...args.devices, args.device] : args.devices;

	const result = await runCapture({
		devices: devices.length > 0 ? devices : undefined,
		developerKey: args.developerKey,
		out: args.out,
		display: parseDisplayMode(args.display, args.headless),
		delayMs: parsePositiveInt(args.delay, "--delay"),
		settleMs: parsePositiveInt(args.settle, "--settle"),
		timeoutMs: parsePositiveInt(args.timeout, "--timeout"),
		sdkBinDir: args.sdkBinDir,
		captureCommand: args.captureCommand,
		noStartSimulator: args.noStartSimulator,
		open: args.open,
		serve: args.serve,
		port: parsePositiveInt(args.port, "--port"),
		includeSource: args.noSource ? false : undefined,
		keepAnnotations: args.keepAnnotations ? true : undefined,
	});

	if (result.hasFailures) {
		process.exitCode = 1;
	}
};

const handleAiContext: CommandHandler = async ({ out, pathOnly }) => {
	runAiContextCommand({ out, pathOnly });
};

const handleSchema: CommandHandler = async ({ positionals, out, pathOnly }) => {
	assertNoExtraPositionals(positionals, 1);
	runSchemaCommand(positionals[0], { out, pathOnly });
};

const COMMAND_HANDLERS: Readonly<Record<string, CommandHandler>> = {
	version: handleVersion,
	help: handleHelp,
	dev: ({ device, developerKey }) => runDev({ device, developerKey }),
	build: ({ device, developerKey, out }) =>
		runBuild({ device, developerKey, out }),
	generate: ({ device, developerKey }) => runGenerate({ device, developerKey }),
	capture: handleCapture,
	"ai-context": handleAiContext,
	schema: handleSchema,
};

const dispatch = (args: ParsedArgs): Promise<unknown> => {
	if (args.command === undefined) {
		return handleHelp(args);
	}
	const handler = COMMAND_HANDLERS[args.command];
	if (!handler) {
		throw new Error(
			`[monkey-story] Unknown command "${args.command}". Run "monkey-story --help" for usage.`,
		);
	}
	if (
		args.command !== "schema" &&
		args.command !== "help" &&
		args.command !== "version"
	) {
		assertNoExtraPositionals(args.positionals, 0);
	}
	return handler(args);
};

const main = async (argv: readonly string[]): Promise<void> => {
	await dispatch(parseArgs(argv));
};

main(process.argv.slice(2)).catch((err: unknown) => {
	console.error(err instanceof Error ? err.message : err);
	process.exit(1);
});

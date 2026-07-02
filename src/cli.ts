import { readFileSync } from "node:fs";
import { trimConversation } from "./trimmer.ts";

export interface CliOptions {
  file: string;
  maxTokens: number;
  keepSystem: boolean;
  pretty: boolean;
  help: boolean;
}

const USAGE = `Usage: ctrim <chat.json> --max-tokens <n> [--drop-system] [--pretty]`;

export function usage(): string {
  return USAGE;
}

export function parseArgs(argv: string[]): CliOptions {
  let file = "";
  let maxTokens = 3000;
  let keepSystem = true;
  let pretty = false;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      help = true;
      continue;
    }
    if (arg === "--max-tokens") {
      const raw = argv[index + 1];
      if (raw === undefined) {
        throw new Error("--max-tokens requires a value");
      }
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error("--max-tokens must be a positive integer");
      }
      maxTokens = parsed;
      index += 1;
      continue;
    }
    if (arg === "--drop-system") {
      keepSystem = false;
      continue;
    }
    if (arg === "--pretty") {
      pretty = true;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`unknown flag: ${arg}`);
    }
    if (file !== "") {
      throw new Error("only one input file is supported");
    }
    file = arg;
  }

  if (!help && file === "") {
    throw new Error("input file is required");
  }

  return { file, maxTokens, keepSystem, pretty, help };
}

interface CliIo {
  out: (text: string) => void;
  err: (text: string) => void;
  read: (path: string, encoding: "utf8") => string;
}

export function run(
  argv: string[],
  io: CliIo = {
    out: (text) => process.stdout.write(text),
    err: (text) => process.stderr.write(text),
    read: (path, encoding) => readFileSync(path, encoding),
  },
): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      io.out(`${USAGE}\n`);
      return 0;
    }
    const raw = io.read(options.file, "utf8");
    const result = trimConversation(JSON.parse(raw) as unknown, {
      maxTokens: options.maxTokens,
      keepSystem: options.keepSystem,
    });
    const output = options.pretty
      ? JSON.stringify(result.document, null, 2)
      : JSON.stringify(result.document);
    io.out(`${output}\n`);
    io.err(`dropped ${result.dropped}; ${result.originalTokens} -> ${result.finalTokens} tokens\n`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    io.err(`ctrim: ${message}\n${USAGE}\n`);
    return 2;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url.endsWith(entry)) {
  process.exitCode = run(process.argv.slice(2));
}

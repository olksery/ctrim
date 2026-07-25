# ctrim

Long chat logs blow through context windows. `ctrim` reads a conversation JSON file, drops the oldest turns, and writes the trimmed document to stdout. System messages stay unless you opt out.

## Behavior

- Accepts a bare message array or an object with a `messages` array.
- Estimates tokens as `ceil(character_count / 4)` plus 4 tokens per message.
- Drops oldest non-system messages first.
- Stops as soon as the document fits `--max-tokens`.
- Writes JSON to stdout and one stats line to stderr.
- Returns exit code 2 for invalid input or an impossible ceiling.

## Usage

```sh
git clone https://github.com/olksery/ctrim
cd ctrim
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```

```json
{"messages":[{"role":"system","content":"You are terse."},{"role":"user","content":"Explain the plan."}]}
```

## Flags

- `--max-tokens <n>`: positive integer ceiling, default `3000`.
- `--drop-system`: allow system messages to be dropped too.
- `--pretty`: indent the output JSON.
- `--help`: print usage.

## Caveats

- The estimator is a fast heuristic, not a model tokenizer.
- A single oversized message can still exceed the ceiling; `ctrim` fails instead of truncating text.
- Message metadata is preserved as-is.

## Tests

```sh
node --experimental-strip-types --test tests/*.test.ts
```

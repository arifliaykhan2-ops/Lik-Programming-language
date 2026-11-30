import { runSource } from "../src/run.ts";

// Runs Lik source with canned answers; returns the screen transcript.
export async function run(source: string, answers: string[] = [], fileName = "test.lik", loopGuard = false) {
  const lines: string[] = [];
  let i = 0;
  const result = await runSource(source, fileName, {
    write: (line) => lines.push(line),
    ask: (q) => {
      const a = answers[i++] ?? "";
      lines.push(`${q} ${a}`);
      return a;
    },
  }, { loopGuard });
  return { ...result, output: lines.join("\n") };
}

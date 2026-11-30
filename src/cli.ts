#!/usr/bin/env node
// `lik` terminal command: işlət (run), çevir (compile to .js), yoxla (check only).

import { readFileSync, readSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { compile, formatError } from "./index.ts";
import { runSource } from "./run.ts";

const USAGE = `Lik — Azərbaycan dilində proqramlaşdırma dili

İstifadə:
  lik işlət <fayl.lik>              proqramı işə salır
  lik çevir <fayl.lik> [-o çıxış]   JavaScript faylı yazır (susmaya görə: fayl.js)
  lik yoxla <fayl.lik>              yalnız xətaları yoxlayır
  lik kömək                         bu mətni göstərir

İngiliscə adlar da işləyir: run, build, check, help.`;

// Reads one line from stdin synchronously (works for a terminal and for piped input).
function readLine(): string | null {
  const bytes: number[] = [];
  const buf = Buffer.alloc(1);
  while (true) {
    let n: number;
    try {
      n = readSync(0, buf, 0, 1, null);
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === "EAGAIN") continue;
      if (code === "EOF") break;
      throw e;
    }
    if (n === 0) {
      if (bytes.length === 0) return null;
      break;
    }
    if (buf[0] === 10) break;
    bytes.push(buf[0]);
  }
  return Buffer.from(bytes).toString("utf8").replace(/\r$/, "");
}

function readSource(file: string | undefined): string {
  if (!file) {
    console.error("Faylın adını yaz, məsələn: lik işlət salam.lik");
    process.exit(2);
  }
  try {
    return readFileSync(file, "utf8");
  } catch {
    console.error(`«${file}» faylı tapılmadı.`);
    process.exit(2);
  }
}

async function main() {
  const [cmd, file, ...rest] = process.argv.slice(2);

  switch (cmd) {
    case "işlət":
    case "islet":
    case "run": {
      const source = readSource(file);
      const result = await runSource(source, basename(file!), {
        write: (line) => process.stdout.write(line + "\n"),
        ask: (question) => {
          process.stdout.write(question + " ");
          const answer = readLine();
          if (!process.stdin.isTTY) process.stdout.write((answer ?? "") + "\n");
          return answer ?? "";
        },
      });
      if (!result.ok) {
        console.error(result.error);
        process.exit(1);
      }
      return;
    }
    case "çevir":
    case "cevir":
    case "build": {
      const source = readSource(file);
      const result = compile(source, { fileName: basename(file!) });
      if (!result.ok) {
        console.error(formatError(result.error, source, basename(file!)));
        process.exit(1);
      }
      const oIndex = rest.indexOf("-o");
      const out = oIndex >= 0 && rest[oIndex + 1] ? rest[oIndex + 1] : file!.replace(/\.lik$/, "") + ".js";
      writeFileSync(out, result.js);
      console.log(`Yazıldı: ${out}`);
      return;
    }
    case "yoxla":
    case "check": {
      const source = readSource(file);
      const result = compile(source, { fileName: basename(file!) });
      if (!result.ok) {
        console.error(formatError(result.error, source, basename(file!)));
        process.exit(1);
      }
      console.log("Xəta tapılmadı.");
      return;
    }
    case undefined:
    case "kömək":
    case "komek":
    case "help":
    case "--help":
    case "-h":
      console.log(USAGE);
      return;
    default:
      console.error(`«${cmd}» əmrini tanımıram.\n\n${USAGE}`);
      process.exit(2);
  }
}

main();

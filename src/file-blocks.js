import fs from "node:fs";
import path from "node:path";

import { UserError } from "./logger.js";
import { loadPrompt } from "./prompts.js";

/**
 * Synthesis edits for a harness that is given no write tool (omp, `src/harness-invoke.js`).
 *
 * The agent answers with whole files in `<backpass-file>` blocks and backpass writes them
 * into the staging copy, so the measured diff, the gates, and the annotate turns work as
 * for a harness that edits in place. Whole files, never find/replace pairs: hunks are
 * still cut from the raw file, not from text the model claims is there.
 */

const BLOCK = /<backpass-file path="([^"\n]+)">\r?\n([\s\S]*?)<\/backpass-file>/g;
const TAG = /<\/?backpass-file\b/;

/** The prompt plus the reply format, in a sibling file; the self-session sentinel stays first. */
export function promptWithFileBlocks(promptFile) {
  const file = `${promptFile}.blocks.md`;
  fs.writeFileSync(file, fs.readFileSync(promptFile, "utf8") + loadPrompt("file-blocks"));
  return file;
}

/** Write every block of `text` under `root`; returns the reply without them. */
export function applyFileBlocks(text, root) {
  const files = [...text.matchAll(BLOCK)].map(([, file, content]) => ({ target: stagedPath(root, file), content }));
  const rest = text.replace(BLOCK, "").trim();
  // A reply cut off inside a block must not pass as "changed nothing" or as half an edit.
  if (TAG.test(rest))
    throw new UserError("synthesis returned an incomplete <backpass-file> block; nothing was written");
  for (const { target, content } of files) {
    const before = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
    let next = content;
    if (before?.includes("\r\n")) next = next.replace(/\r?\n/g, "\r\n");
    if (before && !before.endsWith("\n")) next = next.replace(/\r?\n$/, "");
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, next);
  }
  return rest;
}

/** The staging copy holds plain files only, so a lexical check confines the write. */
function stagedPath(root, file) {
  const target = path.resolve(root, file);
  if (!target.startsWith(path.resolve(root) + path.sep)) {
    throw new UserError(`synthesis tried to write outside the staging copy: ${file}`);
  }
  return target;
}

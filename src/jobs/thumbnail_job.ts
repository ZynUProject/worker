import path from "path";
import fs from "fs";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export interface ThumbnailJobPayload {
  videoId: string;
  inputPath: string;
  outputDir: string;
  timestamps?: number[];
  width?: number;
}

const DEFAULT_TIMESTAMPS = [3, 10, 30];
const DEFAULT_WIDTH = 1280;

export async function processThumbnailJob(payload: ThumbnailJobPayload): Promise<string[]> {
  const { videoId, inputPath, outputDir, timestamps = DEFAULT_TIMESTAMPS, width = DEFAULT_WIDTH } = payload;

  if (!fs.existsSync(inputPath)) throw new Error(`Input file not found: ${inputPath}`);
  fs.mkdirSync(outputDir, { recursive: true });

  const outputs: string[] = [];

  for (const ts of timestamps) {
    const outputPath = path.join(outputDir, `${videoId}_thumb_${ts}s.jpg`);
    await execFileAsync("ffmpeg", [
      "-ss", String(ts),
      "-i", inputPath,
      "-vframes", "1",
      "-vf", `scale=${width}:-1`,
      "-q:v", "2",
      "-y",
      outputPath,
    ]);
    outputs.push(outputPath);
  }

  return outputs;
}

export async function selectBestThumbnail(paths: string[]): Promise<string> {
  // Pick the largest file as a proxy for the most content-rich frame
  let best = paths[0];
  let bestSize = 0;
  for (const p of paths) {
    const size = fs.statSync(p).size;
    if (size > bestSize) { bestSize = size; best = p; }
  }
  return best;
}

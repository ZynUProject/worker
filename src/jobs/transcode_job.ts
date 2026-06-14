import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";

const execFileAsync = promisify(execFile);

export type VideoQuality = "360p" | "480p" | "720p" | "1080p" | "4k";

const QUALITY_SETTINGS: Record<VideoQuality, { scale: string; bitrate: string; audioBitrate: string }> = {
  "360p":  { scale: "640:360",   bitrate: "800k",   audioBitrate: "96k"  },
  "480p":  { scale: "854:480",   bitrate: "1400k",  audioBitrate: "128k" },
  "720p":  { scale: "1280:720",  bitrate: "2800k",  audioBitrate: "128k" },
  "1080p": { scale: "1920:1080", bitrate: "5000k",  audioBitrate: "192k" },
  "4k":    { scale: "3840:2160", bitrate: "15000k", audioBitrate: "256k" },
};

export interface TranscodeJobPayload {
  videoId: string;
  inputPath: string;
  outputDir: string;
  qualities: VideoQuality[];
}

export interface TranscodeResult {
  quality: VideoQuality;
  outputPath: string;
  sizeBytes: number;
  durationMs: number;
}

export async function processTranscodeJob(payload: TranscodeJobPayload): Promise<TranscodeResult[]> {
  const { videoId, inputPath, outputDir, qualities } = payload;

  if (!fs.existsSync(inputPath)) throw new Error(`Input not found: ${inputPath}`);
  fs.mkdirSync(outputDir, { recursive: true });

  const results: TranscodeResult[] = [];

  for (const quality of qualities) {
    const { scale, bitrate, audioBitrate } = QUALITY_SETTINGS[quality];
    const outputPath = path.join(outputDir, `${videoId}_${quality}.mp4`);
    const start = Date.now();

    await execFileAsync("ffmpeg", [
      "-i", inputPath,
      "-vf", `scale=${scale}`,
      "-c:v", "libx264",
      "-b:v", bitrate,
      "-preset", "fast",
      "-c:a", "aac",
      "-b:a", audioBitrate,
      "-movflags", "+faststart",
      "-y",
      outputPath,
    ]);

    results.push({
      quality,
      outputPath,
      sizeBytes: fs.statSync(outputPath).size,
      durationMs: Date.now() - start,
    });
  }

  return results;
}

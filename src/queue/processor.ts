import { QueueManager, JobType } from "./manager";
import { processThumbnailJob, ThumbnailJobPayload } from "../jobs/thumbnail_job";
import { processTranscodeJob, TranscodeJobPayload } from "../jobs/transcode_job";
import { processNotificationJob, NotificationPayload } from "../jobs/notification_job";

const POLL_INTERVAL_MS = 1000;
const CONCURRENCY = 3;

export class QueueProcessor {
  private running = false;
  private activeCount = 0;
  private apiKey: string;

  constructor(private manager: QueueManager, apiKey: string) {
    this.apiKey = apiKey;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    console.log("[QueueProcessor] Started");
    this.loop();
  }

  stop(): void {
    this.running = false;
    console.log("[QueueProcessor] Stopped");
  }

  private async loop(): Promise<void> {
    while (this.running) {
      if (this.activeCount < CONCURRENCY) {
        const types: JobType[] = ["thumbnail", "transcode", "notification"];
        for (const type of types) {
          const job = this.manager.dequeue(type);
          if (job) {
            this.activeCount++;
            this.process(job).finally(() => this.activeCount--);
          }
        }
      }
      await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
    }
  }

  private async process(job: ReturnType<QueueManager["dequeue"]>): Promise<void> {
    if (!job) return;
    try {
      switch (job.type) {
        case "thumbnail":
          await processThumbnailJob(job.payload as ThumbnailJobPayload);
          break;
        case "transcode":
          await processTranscodeJob(job.payload as TranscodeJobPayload);
          break;
        case "notification":
          await processNotificationJob(job.payload as NotificationPayload, this.apiKey);
          break;
      }
      this.manager.complete(job.id);
      console.log(`[QueueProcessor] ✓ ${job.id} (${job.type})`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.manager.fail(job.id, msg);
      console.error(`[QueueProcessor] ✗ ${job.id}: ${msg}`);
    }
  }
}

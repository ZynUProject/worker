export type JobType = "thumbnail" | "transcode" | "notification";
export type JobStatus = "pending" | "running" | "done" | "failed";

export interface Job<T = unknown> {
  id: string;
  type: JobType;
  payload: T;
  status: JobStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export class QueueManager {
  private queues: Map<JobType, Job[]> = new Map([
    ["thumbnail", []],
    ["transcode", []],
    ["notification", []],
  ]);

  private idCounter = 0;

  enqueue<T>(type: JobType, payload: T, maxAttempts = 3): Job<T> {
    const job: Job<T> = {
      id: `job_${++this.idCounter}_${Date.now()}`,
      type,
      payload,
      status: "pending",
      attempts: 0,
      maxAttempts,
      createdAt: new Date(),
    };
    this.queues.get(type)!.push(job as Job);
    return job;
  }

  dequeue(type: JobType): Job | undefined {
    const queue = this.queues.get(type)!;
    const idx = queue.findIndex(j => j.status === "pending");
    if (idx === -1) return undefined;
    const job = queue[idx];
    job.status = "running";
    job.startedAt = new Date();
    job.attempts++;
    return job;
  }

  complete(jobId: string): void {
    const job = this.findJob(jobId);
    if (job) { job.status = "done"; job.completedAt = new Date(); }
  }

  fail(jobId: string, error: string): void {
    const job = this.findJob(jobId);
    if (!job) return;
    job.error = error;
    job.status = job.attempts >= job.maxAttempts ? "failed" : "pending";
  }

  stats(): Record<JobType, Record<JobStatus, number>> {
    const result = {} as Record<JobType, Record<JobStatus, number>>;
    for (const [type, queue] of this.queues) {
      result[type] = { pending: 0, running: 0, done: 0, failed: 0 };
      for (const job of queue) result[type][job.status]++;
    }
    return result;
  }

  private findJob(id: string): Job | undefined {
    for (const queue of this.queues.values()) {
      const job = queue.find(j => j.id === id);
      if (job) return job;
    }
  }
}

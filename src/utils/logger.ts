export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVELS: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

export class Logger {
  private level: number;
  private context: string;

  constructor(context: string, level: LogLevel = "info") {
    this.context = context;
    this.level = LEVELS[level];
  }

  private log(level: LogLevel, message: string, meta?: object): void {
    if (LEVELS[level] < this.level) return;
    const entry = {
      ts: new Date().toISOString(),
      level,
      ctx: this.context,
      msg: message,
      ...(meta ?? {}),
    };
    const out = level === "error" ? process.stderr : process.stdout;
    out.write(JSON.stringify(entry) + "
");
  }

  debug(msg: string, meta?: object): void { this.log("debug", msg, meta); }
  info(msg: string, meta?: object): void  { this.log("info",  msg, meta); }
  warn(msg: string, meta?: object): void  { this.log("warn",  msg, meta); }
  error(msg: string, meta?: object): void { this.log("error", msg, meta); }
}

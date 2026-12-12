import type { Plugin } from "vite";

export interface Block {
  x: number;
  y: number;
  start: number;
  duration: number;
}

export interface RunRequest {
  planner: "global" | "local";
  seed: number;
  blocks: Block[];
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export interface RunResult {
  status: number;
  body: string;
}

export interface EngineConfig {
  executable: string;
  workDir: string;
}

export declare const SCENARIO: { readonly robots: 8; readonly ticks: 400; readonly failures: 10 };
export declare function parseRunRequest(body: unknown): Parsed<RunRequest>;
export declare function cliArguments(request: RunRequest, tracePath: string): string[];
export declare function runSimulation(
  request: RunRequest,
  engine: EngineConfig,
): Promise<RunResult>;
export declare function defaultEngine(root?: string): EngineConfig;
export declare function simApiPlugin(engine: EngineConfig): Plugin;

import { spawn } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';

export interface SupervisedPluginSpec {
  pluginId: string;
  scriptPath: string;
  args: string[];
  env?: Record<string, string>;
}

/**
 * HashiCorp go-plugin style Out-of-Process Plugin Supervisor.
 * Runs each agent plugin driver in an isolated child process with automatic exponential-backoff restarts.
 */
export class PluginProcessSupervisor {
  specs: Map<string, SupervisedPluginSpec>;
  children: Map<string, ChildProcess>;
  stopping: boolean;

  constructor() {
    this.specs = new Map();
    this.children = new Map();
    this.stopping = false;
  }

  register(spec: SupervisedPluginSpec): void {
    this.specs.set(spec.pluginId, spec);
  }

  startAll(): void {
    this.stopping = false;
    for (const spec of this.specs.values()) {
      this.spawnOne(spec, 0);
    }
  }

  private spawnOne(spec: SupervisedPluginSpec, attempt: number): void {
    if (this.stopping) return;
    const child = spawn(process.execPath, ['--no-warnings', spec.scriptPath, ...spec.args], {
      env: { ...process.env, ...spec.env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.children.set(spec.pluginId, child);

    child.on('exit', (code) => {
      this.children.delete(spec.pluginId);
      if (this.stopping) return;
      const delayMs = Math.min(30_000, 1_000 * Math.pow(2, Math.min(attempt, 5)));
      setTimeout(() => this.spawnOne(spec, attempt + 1), delayMs).unref?.();
      void code;
    });
  }

  async stopAll(): Promise<void> {
    this.stopping = true;
    for (const child of this.children.values()) {
      try {
        child.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
    this.children.clear();
  }
}

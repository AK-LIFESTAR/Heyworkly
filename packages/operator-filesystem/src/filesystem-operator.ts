import * as fs from 'fs/promises';
import * as path from 'path';
import type { OperatorResult } from '@heyworkly/core';
import { FileBackup } from './file-backup.js';

export class FilesystemOperator {
  private backup = new FileBackup();

  async read(filePath: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      return { success: true, data: content, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async write(filePath: string, content: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      await this.backup.backupIfExists(filePath);
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, content, 'utf-8');
      return { success: true, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async list(dirPath: string, recursive = false): Promise<OperatorResult> {
    const start = Date.now();
    try {
      if (recursive) {
        const entries = await this.listRecursive(dirPath);
        return { success: true, data: entries, durationMs: Date.now() - start };
      }
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const result = entries.map((e) => ({
        name: e.name,
        isDirectory: e.isDirectory(),
        path: path.join(dirPath, e.name),
      }));
      return { success: true, data: result, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async move(from: string, to: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      await this.backup.backupIfExists(from);
      await fs.mkdir(path.dirname(to), { recursive: true });
      await fs.rename(from, to);
      return { success: true, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async remove(filePath: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      await this.backup.backupIfExists(filePath);
      await fs.rm(filePath, { recursive: true });
      return { success: true, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async search(dirPath: string, pattern: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      const allFiles = await this.listRecursive(dirPath);
      const regex = new RegExp(pattern, 'i');
      const matches = allFiles.filter((f) => regex.test(f.name));
      return { success: true, data: matches, durationMs: Date.now() - start };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  async stat(filePath: string): Promise<OperatorResult> {
    const start = Date.now();
    try {
      const stats = await fs.stat(filePath);
      return {
        success: true,
        data: {
          size: stats.size,
          isFile: stats.isFile(),
          isDirectory: stats.isDirectory(),
          createdAt: stats.birthtime.getTime(),
          modifiedAt: stats.mtime.getTime(),
        },
        durationMs: Date.now() - start,
      };
    } catch (error) {
      return { success: false, error: (error as Error).message, durationMs: Date.now() - start };
    }
  }

  getBackup(): FileBackup {
    return this.backup;
  }

  private async listRecursive(
    dirPath: string,
  ): Promise<Array<{ name: string; isDirectory: boolean; path: string }>> {
    const results: Array<{ name: string; isDirectory: boolean; path: string }> = [];
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      results.push({ name: entry.name, isDirectory: entry.isDirectory(), path: fullPath });
      if (entry.isDirectory()) {
        const sub = await this.listRecursive(fullPath);
        results.push(...sub);
      }
    }
    return results;
  }
}

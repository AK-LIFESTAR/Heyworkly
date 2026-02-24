import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

interface BackupEntry {
  originalPath: string;
  backupPath: string;
  timestamp: number;
}

export class FileBackup {
  private backups: BackupEntry[] = [];
  private backupDir: string;

  constructor(backupDir?: string) {
    this.backupDir = backupDir ?? path.join(os.tmpdir(), 'heyworkly-backups');
  }

  async backupIfExists(filePath: string): Promise<string | null> {
    try {
      await fs.access(filePath);
    } catch {
      return null;
    }

    await fs.mkdir(this.backupDir, { recursive: true });
    const backupName = `${Date.now()}-${path.basename(filePath)}`;
    const backupPath = path.join(this.backupDir, backupName);
    await fs.copyFile(filePath, backupPath);

    this.backups.push({ originalPath: filePath, backupPath, timestamp: Date.now() });
    return backupPath;
  }

  async restore(originalPath: string): Promise<boolean> {
    const entry = [...this.backups].reverse().find((b) => b.originalPath === originalPath);
    if (!entry) return false;

    await fs.copyFile(entry.backupPath, originalPath);
    return true;
  }

  getBackups(): BackupEntry[] {
    return [...this.backups];
  }

  async cleanup(olderThanMs = 86400000): Promise<number> {
    const cutoff = Date.now() - olderThanMs;
    const toRemove = this.backups.filter((b) => b.timestamp < cutoff);
    for (const entry of toRemove) {
      try { await fs.rm(entry.backupPath); } catch {}
    }
    this.backups = this.backups.filter((b) => b.timestamp >= cutoff);
    return toRemove.length;
  }
}

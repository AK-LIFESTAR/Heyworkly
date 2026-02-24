import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';
import { FilesystemOperator } from '../filesystem-operator.js';

describe('FilesystemOperator', () => {
  let op: FilesystemOperator;
  let tmpDir: string;

  beforeEach(async () => {
    op = new FilesystemOperator();
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'hw-fs-test-'));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('should write and read a file', async () => {
    const filePath = path.join(tmpDir, 'test.txt');
    const writeResult = await op.write(filePath, 'hello world');
    expect(writeResult.success).toBe(true);

    const readResult = await op.read(filePath);
    expect(readResult.success).toBe(true);
    expect(readResult.data).toBe('hello world');
  });

  it('should list directory contents', async () => {
    await fs.writeFile(path.join(tmpDir, 'a.txt'), 'a');
    await fs.writeFile(path.join(tmpDir, 'b.txt'), 'b');
    const result = await op.list(tmpDir);
    expect(result.success).toBe(true);
    expect((result.data as Array<unknown>).length).toBe(2);
  });

  it('should move a file', async () => {
    const src = path.join(tmpDir, 'src.txt');
    const dest = path.join(tmpDir, 'dest.txt');
    await fs.writeFile(src, 'content');
    const result = await op.move(src, dest);
    expect(result.success).toBe(true);
    const content = await fs.readFile(dest, 'utf-8');
    expect(content).toBe('content');
  });

  it('should delete a file', async () => {
    const filePath = path.join(tmpDir, 'delete-me.txt');
    await fs.writeFile(filePath, 'bye');
    const result = await op.remove(filePath);
    expect(result.success).toBe(true);
    await expect(fs.access(filePath)).rejects.toThrow();
  });

  it('should search files by pattern', async () => {
    await fs.writeFile(path.join(tmpDir, 'report.pdf'), '');
    await fs.writeFile(path.join(tmpDir, 'photo.jpg'), '');
    await fs.writeFile(path.join(tmpDir, 'notes.pdf'), '');
    const result = await op.search(tmpDir, '\\.pdf$');
    expect(result.success).toBe(true);
    expect((result.data as Array<unknown>).length).toBe(2);
  });

  it('should get file stats', async () => {
    const filePath = path.join(tmpDir, 'stats.txt');
    await fs.writeFile(filePath, 'hello');
    const result = await op.stat(filePath);
    expect(result.success).toBe(true);
    expect((result.data as { isFile: boolean }).isFile).toBe(true);
  });

  it('should backup file before write', async () => {
    const filePath = path.join(tmpDir, 'overwrite.txt');
    await fs.writeFile(filePath, 'original');
    await op.write(filePath, 'modified');
    expect(op.getBackup().getBackups().length).toBeGreaterThanOrEqual(1);
    const restored = await op.getBackup().restore(filePath);
    expect(restored).toBe(true);
    const content = await fs.readFile(filePath, 'utf-8');
    expect(content).toBe('original');
  });

  it('should return error for non-existent file', async () => {
    const result = await op.read('/nonexistent/file.txt');
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});

import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { Injectable } from '@nestjs/common';
import { StorageService } from './storage.service';
import { UPLOAD_DIR } from './upload-dir';

const PREFIX = '/uploads/';

@Injectable()
export class LocalStorageService extends StorageService {
  async save(folder: string, data: Buffer, ext: string): Promise<string> {
    const dir = join(UPLOAD_DIR, folder);
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(dir, name), data);
    return `${PREFIX}${folder}/${name}`;
  }

  async remove(path: string): Promise<void> {
    if (!path.startsWith(PREFIX)) return; // not one of our files
    const file = resolve(UPLOAD_DIR, path.slice(PREFIX.length));
    if (!file.startsWith(UPLOAD_DIR + sep)) return; // never delete outside the folder
    await rm(file, { force: true });
  }
}

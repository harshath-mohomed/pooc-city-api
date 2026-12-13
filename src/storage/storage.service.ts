/** Where files are kept. Today the disk, later maybe MinIO or S3. */
export abstract class StorageService {
  /** Saves a file and returns the path to store in the database. */
  abstract save(folder: string, data: Buffer, ext: string): Promise<string>;
  /** Deletes a file by the path that save() returned. Never throws for unknown paths. */
  abstract remove(path: string): Promise<void>;
}

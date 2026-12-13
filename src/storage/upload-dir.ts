import { join } from 'node:path';

/** Where uploaded files live. The same folder is served at /uploads. */
export const UPLOAD_DIR = join(process.cwd(), 'uploads');

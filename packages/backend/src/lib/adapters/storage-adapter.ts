/**
 * Storage Adapter Interface
 * For external file/object storage
 */

export interface StorageObject {
  key: string;
  data: Buffer | string;
  contentType?: string;
  metadata?: Record<string, string>;
}

export interface IStorageAdapter {
  readonly name: string;

  upload(object: StorageObject): Promise<{ url: string; key: string }>;

  download(key: string): Promise<Buffer>;

  delete(key: string): Promise<void>;

  getSignedUrl(key: string, expiresIn?: number): Promise<string>;
}

// Local file system implementation
export class LocalStorageAdapter implements IStorageAdapter {
  readonly name = 'local';

  constructor(private basePath: string) {}

  async upload(object: StorageObject): Promise<{ url: string; key: string }> {
    // In a real implementation, would write to disk
    return {
      url: `file://${this.basePath}/${object.key}`,
      key: object.key,
    };
  }

  async download(key: string): Promise<Buffer> {
    // In a real implementation, would read from disk
    throw new Error('Not implemented');
  }

  async delete(key: string): Promise<void> {
    // In a real implementation, would delete file
  }

  async getSignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return `file://${this.basePath}/${key}?expires=${expiresIn}`;
  }
}

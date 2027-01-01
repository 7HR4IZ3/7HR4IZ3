import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import type { FileSystemItem } from '../types';

export class FileSystemService {
  /**
   * Initialize file system service and check permissions
   */
  static async initialize(): Promise<void> {
    try {
      // Test basic file system access
      await Filesystem.readdir({
        path: '',
        directory: Directory.Documents
      });
      console.log('File system access initialized successfully');
    } catch (error) {
      console.error('Failed to initialize file system access:', error);
      throw error;
    }
  }

  /**
   * Read directory contents
   */
  static async readDirectory(path: string): Promise<FileSystemItem[]> {
    try {
      const result = await Filesystem.readdir({
        path,
        directory: Directory.Documents
      });

      return result.files.map(file => ({
        name: file.name,
        path: `${path}/${file.name}`,
        type: file.type === 'directory' ? 'directory' : 'file',
        size: file.size,
        lastModified: file.mtime ? new Date(file.mtime) : undefined
      }));
    } catch (error) {
      console.error('Failed to read directory:', error);
      throw error;
    }
  }

  /**
   * Read file contents
   */
  static async readFile(path: string): Promise<string> {
    try {
      const result = await Filesystem.readFile({
        path,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      });
      return result.data as string;
    } catch (error) {
      console.error('Failed to read file:', error);
      throw error;
    }
  }

  /**
   * Write file contents
   */
  static async writeFile(path: string, data: string): Promise<void> {
    try {
      await Filesystem.writeFile({
        path,
        data,
        directory: Directory.Documents,
        encoding: Encoding.UTF8
      });
    } catch (error) {
      console.error('Failed to write file:', error);
      throw error;
    }
  }
}
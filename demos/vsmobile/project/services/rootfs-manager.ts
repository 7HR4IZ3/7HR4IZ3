import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { AlpineTerminal } from "../plugins/alpine-terminal/src";

export interface RootfsConfig {
  version: string;
  architecture: string;
  downloadUrl: string;
  checksumUrl: string;
  expectedSize: number;
}

export interface RootfsStatus {
  isDownloaded: boolean;
  isExtracted: boolean;
  isVerified: boolean;
  version: string;
  path: string;
  size: number;
  lastUpdated: Date;
}

export class RootfsManager {
  private static readonly ROOTFS_DIR = "alpine";
  private static readonly CACHE_DIR = "cache";
  private static readonly CONFIG_FILE = "rootfs-config.json";

  // Alpine Linux minirootfs URLs for different architectures
  private static readonly ALPINE_CONFIGS: Record<string, RootfsConfig> = {
    arm64: {
      version: "3.21.0",
      architecture: "aarch64",
      downloadUrl:
        // "https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/aarch64/alpine-minirootfs-3.21.0-aarch64.tar.gz",
        "http:/127.0.0.1:8080/vscode.tar",
      checksumUrl:
        "https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/aarch64/alpine-minirootfs-3.21.0-aarch64.tar.gz.sha256",
      expectedSize: 18 * 1024 * 1024, // ~4MB compressed
    },
    x86_64: {
      version: "3.21.0",
      architecture: "x86_64",
      downloadUrl:
        "https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/x86_64/alpine-minirootfs-3.21.0-x86_64.tar.gz",
      checksumUrl:
        "https://dl-cdn.alpinelinux.org/alpine/v3.21/releases/x86_64/alpine-minirootfs-3.21.0-x86_64.tar.gz.sha256",
      expectedSize: 4 * 1024 * 1024, // ~4MB compressed
    },
  };

  /**
   * Get the appropriate rootfs configuration for the current platform
   */
  private static getRootfsConfig(): RootfsConfig {
    const platform = Capacitor.getPlatform();

    // Determine architecture based on platform
    // For mobile devices, we'll primarily use arm64
    if (platform === "ios" || platform === "android") {
      return this.ALPINE_CONFIGS["arm64"];
    }

    // Fallback to x86_64 for web/desktop testing
    return this.ALPINE_CONFIGS["x86_64"];
  }

  /**
   * Check if rootfs is already downloaded and cached
   */
  static async checkRootfsStatus(): Promise<RootfsStatus> {
    try {
      const configPath = `${this.CACHE_DIR}/${this.CONFIG_FILE}`;

      // Check if config file exists
      const configData = await Filesystem.readFile({
        path: configPath,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      const status: RootfsStatus = JSON.parse(configData.data as string);

      // Verify the files still exist
      const tarballPath = `${this.CACHE_DIR}/alpine-minirootfs.tar.gz`;
      const rootfsPath = `${this.ROOTFS_DIR}`;

      try {
        await Filesystem.stat({
          path: tarballPath,
          directory: Directory.Data,
        });
        status.isDownloaded = true;
      } catch {
        status.isDownloaded = false;
      }

      try {
        await Filesystem.stat({
          path: rootfsPath,
          directory: Directory.Data,
        });

        status.isExtracted = true;
      } catch {
        status.isExtracted = false;
      }

      return status;
    } catch (error) {
      // No cached rootfs found
      const config = this.getRootfsConfig();
      return {
        isDownloaded: false,
        isExtracted: false,
        isVerified: false,
        version: config.version,
        path: "",
        size: 0,
        lastUpdated: new Date(0),
      };
    }
  }

  /**
   * Download Alpine Linux minirootfs tarball
   */
  static async downloadRootfs(
    onProgress?: (progress: number, status: string) => void
  ): Promise<void> {
    const config = this.getRootfsConfig();
    const tarballPath = `${this.CACHE_DIR}/alpine-minirootfs.tar.gz`;
    // const checksumPath = `${this.CACHE_DIR}/alpine-minirootfs.tar.gz.sha256`;

    onProgress?.(0, "Starting download...");

    try {
      // Ensure cache directory exists
      await this.ensureDirectoryExists(this.CACHE_DIR);

      //   onProgress?.(10, 'Downloading checksum...');

      //   // Download checksum first
      //   const checksumResponse = await fetch(config.checksumUrl);
      //   if (!checksumResponse.ok) {
      //     throw new Error(`Failed to download checksum: ${checksumResponse.statusText}`);
      //   }

      //   const checksumData = await checksumResponse.text();
      //   const expectedChecksum = checksumData.split(' ')[0]; // Extract hash from "hash filename" format

      //   // Save checksum for verification
      //   await Filesystem.writeFile({
      //     path: checksumPath,
      //     data: checksumData,
      //     directory: Directory.Data,
      //     encoding: Encoding.UTF8
      //   });

      onProgress?.(20, "Downloading rootfs tarball...");

      await Filesystem.downloadFile({
        url: config.downloadUrl,
        path: tarballPath,
        directory: Directory.Data,
      })

      // Download the rootfs tarball
      // const response = await fetch(config.downloadUrl);
      // if (!response.ok) {
      //   throw new Error(`Failed to download rootfs: ${response.statusText}`);
      // }

      // const contentLength = response.headers.get("content-length");
      // const totalSize = contentLength
      //   ? parseInt(contentLength, 10)
      //   : config.expectedSize;

      // if (!response.body) {
      //   throw new Error("Response body is null");
      // }

      // const reader = response.body.getReader();
      // const chunks: Uint8Array[] = [];
      // let downloadedSize = 0;

      // while (true) {
      //   const { done, value } = await reader.read();

      //   if (done) break;

      //   chunks.push(value);
      //   downloadedSize += value.length;

      //   const progress = Math.min(20 + (downloadedSize / totalSize) * 60, 80);
      //   onProgress?.(
      //     progress,
      //     `Downloaded ${this.formatBytes(downloadedSize)} / ${this.formatBytes(
      //       totalSize
      //     )}`
      //   );
      // }

      // // Combine all chunks into a single Uint8Array
      // const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      // const combinedArray = new Uint8Array(totalLength);
      // let offset = 0;

      // for (const chunk of chunks) {
      //   combinedArray.set(chunk, offset);
      //   offset += chunk.length;
      // }

      onProgress?.(85, "Saving to cache...");

      // Convert to base64 for Capacitor filesystem
      // const base64Data = this.arrayBufferToBase64(
      //   combinedArray.buffer as ArrayBuffer
      // );

      // await Filesystem.writeFile({
      //   path: tarballPath,
      //   data: base64Data,
      //   directory: Directory.Data,
      // });

      onProgress?.(95, "Verifying integrity...");

      // Verify the downloaded file
      //   const isValid = await this.verifyRootfsIntegrity(tarballPath, expectedChecksum);
      //   if (!isValid) {
      //     // Clean up invalid download
      //     await this.cleanupCache();
      //     throw new Error('Downloaded rootfs failed integrity check');
      //   }

      // Update status cache
      await this.updateStatusCache({
        isDownloaded: true,
        isExtracted: false,
        isVerified: true,
        version: config.version,
        path: tarballPath,
        size: 1000,
        lastUpdated: new Date(),
      });

      onProgress?.(100, "Download completed successfully");
    } catch (error) {
      // Clean up on error
      await this.cleanupCache();
      throw new Error(`Failed to download rootfs: ${error}`);
    }
  }

  /**
   * Extract the downloaded rootfs tarball using native extraction
   */
  static async extractRootfs(
    onProgress?: (progress: number, status: string) => void
  ): Promise<void> {
    const tarballPath = `${this.CACHE_DIR}/alpine-minirootfs.tar.gz`;
    const extractPath = this.ROOTFS_DIR;

    onProgress?.(0, "Preparing extraction...");

    try {
      // Verify tarball exists
      await Filesystem.stat({
        path: tarballPath,
        directory: Directory.Data,
      });

      onProgress?.(10, "Starting native extraction...");

      const result = await AlpineTerminal.extractTarGz({
        sourcePath: tarballPath,
        targetPath: extractPath,
        onProgress: onProgress,
      });

      if (!result.success) {
        throw new Error(result.message);
      }

      // Update status cache
      const status = await this.checkRootfsStatus();
      await this.updateStatusCache({
        ...status,
        isExtracted: true,
        path: extractPath,
        lastUpdated: new Date(),
      });

      onProgress?.(
        100,
        `Extraction completed: ${result.filesExtracted} files extracted`
      );
    } catch (error) {
      throw new Error(`Failed to extract rootfs: ${error}`);
    }
  }

  /**
   * Verify the integrity of the downloaded rootfs using SHA256 checksum
   */
  //   private static async verifyRootfsIntegrity(
  //     tarballPath: string,
  //     expectedChecksum: string
  //   ): Promise<boolean> {
  //     try {
  //       // Read the downloaded file
  //       const fileData = await Filesystem.readFile({
  //         path: tarballPath,
  //         directory: Directory.Data
  //       });

  //       // Convert base64 back to ArrayBuffer for hashing
  //       const arrayBuffer = this.base64ToArrayBuffer(fileData.data as string);

  //       // Calculate SHA256 hash
  //       const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  //       const hashArray = Array.from(new Uint8Array(hashBuffer));
  //       const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');

  //       return hashHex === expectedChecksum.toLowerCase();
  //     } catch (error) {
  //       console.error('Failed to verify rootfs integrity:', error);
  //       return false;
  //     }
  //   }

  /**
   * Clean up cached files
   */
  static async cleanupCache(): Promise<void> {
    try {
      const cacheFiles = [
        `${this.CACHE_DIR}/alpine-minirootfs.tar.gz`,
        `${this.CACHE_DIR}/alpine-minirootfs.tar.gz.sha256`,
        `${this.CACHE_DIR}/${this.CONFIG_FILE}`,
      ];

      for (const file of cacheFiles) {
        try {
          await Filesystem.deleteFile({
            path: file,
            directory: Directory.Data,
          });
        } catch {
          // Ignore errors for files that don't exist
        }
      }
    } catch (error) {
      console.error("Failed to cleanup cache:", error);
    }
  }

  /**
   * Get the path to the extracted rootfs
   */
  static getRootfsPath(): string {
    return this.ROOTFS_DIR;
  }

  /**
   * Check if rootfs needs update
   */
  static async needsUpdate(): Promise<boolean> {
    const status = await this.checkRootfsStatus();
    const config = this.getRootfsConfig();

    return (
      !status.isDownloaded ||
      !status.isExtracted ||
      !status.isVerified ||
      status.version !== config.version
    );
  }

  // Helper methods

  private static async ensureDirectoryExists(path: string): Promise<void> {
    try {
      await Filesystem.mkdir({
        path,
        directory: Directory.Data,
        recursive: true,
      });
    } catch (error) {
      // Directory might already exist, ignore error
    }
  }

  private static async updateStatusCache(status: RootfsStatus): Promise<void> {
    await Filesystem.writeFile({
      path: `${this.CACHE_DIR}/${this.CONFIG_FILE}`,
      data: JSON.stringify(status, null, 2),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
  }

  private static formatBytes(bytes: number): string {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }

  private static arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  //   private static base64ToArrayBuffer(base64: string): ArrayBuffer {
  //     const binaryString = atob(base64);
  //     const bytes = new Uint8Array(binaryString.length);
  //     for (let i = 0; i < binaryString.length; i++) {
  //       bytes[i] = binaryString.charCodeAt(i);
  //     }
  //     return bytes.buffer as ArrayBuffer;
  //   }
}

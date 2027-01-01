// Core types for VS Code Mobile Environment

export interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  lastModified?: Date;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  lastOpened: Date;
  type: 'folder' | 'workspace';
}

export interface EditorConfig {
  theme: 'light' | 'dark' | 'auto';
  fontSize: number;
  tabSize: number;
  wordWrap: boolean;
}

// Alpine Linux rootfs management types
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

// Environment management types
export interface MountPoint {
  source: string;
  target: string;
  readonly: boolean;
}

export interface EnvironmentConfig {
  rootfsPath: string;
  mountPoints: MountPoint[];
  environmentVariables: Record<string, string>;
  packageList: string[];
}

export interface SystemStatus {
  environmentReady: boolean;
  codeServerRunning: boolean;
  memoryUsage: number;
  storageUsage: number;
  activeProjects: Project[];
}
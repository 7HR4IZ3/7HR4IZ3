export interface AlpineTerminalPlugin {
  /**
   * Execute a command and return the result immediately
   */
  exec(options: { command: string; alpine?: boolean }): Promise<{ output: string; error: string; exitCode: number }>;

  /**
   * Start a long-running process and return a process ID
   */
  startProcess(options: { command: string; alpine?: boolean }): Promise<{ pid: string }>;

  /**
   * Write input to a running process
   */
  writeToProcess(options: { pid: string; input: string }): Promise<{ success: boolean }>;

  /**
   * Stop a running process
   */
  stopProcess(options: { pid: string }): Promise<{ success: boolean }>;

  /**
   * Check if a process is running
   */
  isProcessRunning(options: { pid: string }): Promise<{ status: 'running' | 'exited' | 'not_found' }>;

  /**
   * Load a native library
   */
  loadLibrary(options: { path: string }): Promise<{ success: boolean; message: string }>;

  /**
   * Initialize Alpine Linux environment
   */
  initializeAlpine(): Promise<{ success: boolean; message: string }>;

  /**
   * Get Alpine environment status
   */
  getAlpineStatus(): Promise<{ 
    initialized: boolean; 
    prootAvailable: boolean; 
    rootfsPath: string;
    architecture: string;
  }>;

  /**
   * Install Alpine packages
   */
  installPackages(options: { packages: string[] }): Promise<{ success: boolean; output: string }>;

  /**
   * Setup code-server in Alpine environment
   */
  setupCodeServer(): Promise<{ success: boolean; message: string; url?: string }>;

  /**
   * Start code-server
   */
  startCodeServer(): Promise<{ success: boolean; message: string; url?: string; pid?: string }>;

  /**
   * Stop code-server
   */
  stopCodeServer(): Promise<{ success: boolean; message: string }>;

  /**
   * Get code-server status
   */
  getCodeServerStatus(): Promise<{ 
    running: boolean; 
    pid?: string; 
    url?: string; 
    installed: boolean;
    version?: string;
  }>;

  /**
   * Install development tools
   */
  installDevTools(): Promise<{ success: boolean; output: string }>;

  /**
   * Create a new project from template
   */
  createProject(options: { 
    name: string; 
    template: 'react' | 'capacitor' | 'node' | 'python'; 
    path?: string;
  }): Promise<{ success: boolean; message: string; projectPath: string }>;

  /**
   * Get system information and paths
   */
  getSystemInfo(): Promise<{
    nativeLibraryDir: string;
    filesDir: string;
    cacheDir: string;
    packageName: string;
    versionName: string;
    versionCode: number;
    targetSdkVersion: number;
    architecture: string;
    availableProcessors: number;
    totalMemory: number;
    freeMemory: number;
  }>;

  /**
   * Get application logs
   */
  getLogs(options?: { lines?: number }): Promise<{ logs: string[] }>;

  /**
   * Extract tar.gz file to specified directory with symlink support
   */
  extractTarGz(options: {
    sourcePath: string;
    targetPath: string;
    onProgress?: (progress: number, status: string) => void;
  }): Promise<{ success: boolean; message: string; filesExtracted: number }>;

  /**
   * Add a listener for process output
   */
  addListener(
    eventName: 'processOutput',
    listenerFunc: (event: { pid: string; type: 'stdout' | 'stderr' | 'exit'; data: string }) => void,
  ): Promise<any>;

  /**
   * Remove all listeners for this plugin
   */
  removeAllListeners(): Promise<void>;
}

export interface ProcessOutputEvent {
  pid: string;
  type: 'stdout' | 'stderr' | 'exit';
  data: string;
}
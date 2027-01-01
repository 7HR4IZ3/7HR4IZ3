import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Capacitor } from "@capacitor/core";
import { RootfsManager } from "./rootfs-manager";
import { AlpineTerminal } from "../plugins/alpine-terminal/src";
import type { EnvironmentConfig, MountPoint, SystemStatus } from "../types";

export interface ProotConfig {
  binaryPath: string;
  architecture: string;
  version: string;
  downloadUrl: string;
}

export interface EnvironmentInitOptions {
  onProgress?: (progress: number, status: string) => void;
  forceReinstall?: boolean;
  customMountPoints?: MountPoint[];
}

export class EnvironmentManager {
  private static readonly PROOT_DIR = "proot";
  private static readonly ENV_CONFIG_FILE = "environment-config.json";
  private static isInitialized = false;
  private static currentConfig: EnvironmentConfig | null = null;

  // Proot binary configurations for different architectures
  private static readonly PROOT_CONFIGS: Record<string, ProotConfig> = {
    arm64: {
      binaryPath: "proot-arm64",
      architecture: "aarch64",
      version: "5.3.0",
      downloadUrl:
        "https://github.com/proot-me/proot/releases/download/v5.3.0/proot-v5.3.0-aarch64-static",
    },
    x86_64: {
      binaryPath: "proot-x86_64",
      architecture: "x86_64",
      version: "5.3.0",
      downloadUrl:
        "https://github.com/proot-me/proot/releases/download/v5.3.0/proot-v5.3.0-x86_64-static",
    },
  };

  /**
   * Initialize the Linux environment with proot
   */
  static async initializeEnvironment(
    options: EnvironmentInitOptions = {}
  ): Promise<void> {
    const {
      onProgress,
      forceReinstall = false,
      customMountPoints = [],
    } = options;

    try {
      onProgress?.(0, "Starting environment initialization...");

      // Check if already initialized and not forcing reinstall
      if (this.isInitialized && !forceReinstall) {
        onProgress?.(100, "Environment already initialized");
        return;
      }

      onProgress?.(10, "Checking rootfs availability...");

      // Ensure rootfs is available
      const rootfsStatus = await RootfsManager.checkRootfsStatus();
      if (!rootfsStatus.isDownloaded || !rootfsStatus.isExtracted) {
        throw new Error(
          "Alpine Linux rootfs is not available. Please download and extract it first."
        );
      }

      onProgress?.(20, "Setting up proot binary...");

      // Setup proot binary
      await this.setupProotBinary();

      onProgress?.(40, "Configuring mount points...");

      // Configure mount points
      const mountPoints = await this.configureMountPoints(customMountPoints);

      onProgress?.(60, "Creating environment configuration...");

      // Create environment configuration
      const config: EnvironmentConfig = {
        rootfsPath: RootfsManager.getRootfsPath(),
        mountPoints,
        environmentVariables: this.getDefaultEnvironmentVariables(),
        packageList: this.getDefaultPackageList(),
      };

      onProgress?.(70, "Saving configuration...");

      // Save configuration
      await this.saveEnvironmentConfig(config);
      this.currentConfig = config;
      
      onProgress?.(80, "Initializing environment...");
      
      // Initialize the proot environment
      await this.initializeProotEnvironment(config);
  
      this.isInitialized = true;
      onProgress?.(100, "Environment initialization completed");
    } catch (error) {
      this.isInitialized = false;
      throw new Error(`Failed to initialize environment: ${error}`);
    }
  }

  /**
   * Start essential services in the Linux environment
   */
  static async startServices(): Promise<void> {
    if (!this.isInitialized || !this.currentConfig) {
      throw new Error("Environment not initialized");
    }

    try {
      console.log("Starting essential Linux services...");

      // Initialize package manager database
      await this.initializePackageManager();

      // Set up basic system directories and permissions
      await this.setupSystemDirectories();

      // Initialize environment variables and shell
      await this.initializeShellEnvironment();

      console.log("Essential services started successfully");
    } catch (error) {
      throw new Error(`Failed to start services: ${error}`);
    }
  }

  /**
   * Execute a command in the proot environment
   */
  static async executeCommand(
    command: string,
    args: string[] = [],
    options: { cwd?: string; env?: Record<string, string> } = {}
  ): Promise<{ stdout: string; stderr: string; exitCode: number }> {
    if (!this.isInitialized || !this.currentConfig) {
      throw new Error("Environment not initialized");
    }

    try {
      // Import Alpine Terminal plugin

      // Construct full command with arguments
      const fullCommand =
        args.length > 0 ? `${command} ${args.join(" ")}` : command;

      // Add working directory change if specified
      const finalCommand = options.cwd
        ? `cd ${options.cwd} && ${fullCommand}`
        : fullCommand;

      // Execute command in Alpine environment
      const result = await AlpineTerminal.exec({
        command: finalCommand,
        alpine: true,
      });

      return {
        stdout: result.output,
        stderr: "", // Alpine Terminal plugin combines output
        exitCode: result.exitCode,
      };
    } catch (error) {
      return {
        stdout: "",
        stderr: `Error executing command: ${error}`,
        exitCode: 1,
      };
    }
  }

  /**
   * Mount file systems for the Linux environment
   */
  static async mountFileSystems(): Promise<void> {
    if (!this.currentConfig) {
      throw new Error("Environment not configured");
    }

    try {
      console.log("Mounting file systems...");

      for (const mountPoint of this.currentConfig.mountPoints) {
        console.log(
          `Mounting ${mountPoint.source} -> ${mountPoint.target} (readonly: ${mountPoint.readonly})`
        );

        // Ensure target directory exists in rootfs
        const targetPath = `${this.currentConfig.rootfsPath}${mountPoint.target}`;
        await this.ensureDirectoryExists(targetPath);

        // In a real implementation, this would configure proot mount bindings
        // For now, we'll create symbolic links or copy files as needed
      }

      console.log("File systems mounted successfully");
    } catch (error) {
      throw new Error(`Failed to mount file systems: ${error}`);
    }
  }

  /**
   * Clean up the environment
   */
  static async cleanupEnvironment(): Promise<void> {
    try {
      console.log("Cleaning up environment...");

      // In a real implementation, this would:
      // - Terminate proot processes
      // - Unmount file systems
      // - Clean up temporary files

      this.isInitialized = false;
      this.currentConfig = null;

      console.log("Environment cleanup completed");
    } catch (error) {
      console.error("Error during environment cleanup:", error);
    }
  }

  /**
   * Get current system status
   */
  static async getSystemStatus(): Promise<SystemStatus> {
    let codeServerRunning = false;

    // Check code-server status if environment is ready
    if (this.isInitialized) {
      try {
        const codeServerStatus = await AlpineTerminal.getCodeServerStatus();
        codeServerRunning = codeServerStatus.running;
      } catch (error) {
        console.log("Failed to check code-server status:", error);
      }
    }

    return {
      environmentReady: this.isInitialized,
      codeServerRunning,
      memoryUsage: 0, // Would be calculated from actual system metrics
      storageUsage: 0, // Would be calculated from actual storage usage
      activeProjects: [], // Would be populated from project manager
    };
  }

  /**
   * Check if environment is ready
   */
  static isEnvironmentReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get current environment configuration
   */
  static getCurrentConfig(): EnvironmentConfig | null {
    return this.currentConfig;
  }

  /**
   * Setup code-server with progressive step-by-step execution and progress tracking
   */
  static async setupCodeServerProgressive(
    onProgress?: (progress: number, status: string, step: number, totalSteps: number) => void
  ): Promise<{ success: boolean; message: string; url?: string }> {
    if (!this.isInitialized) {
      throw new Error("Environment not initialized");
    }

    try {
      // Define setup steps based on the shell scripts
      const setupSteps = [
        // {
        //   name: "Check existing installation",
        //   command: `
        //   set -e
        //   echo "Initializing VS Code Server environment..."

        //   # Check if code-server is already installed
        //   if command -v code-server >/dev/null 2>&1; then
        //       echo "✅ Code-server is already installed"
              
        //       # Check if it's running
        //       if pgrep -f "code-server" >/dev/null; then
        //           echo "✅ Code-server is running"
        //           echo "🌐 Access URL: http://localhost:8080"
        //       else
        //           echo "⚠️  Code-server is installed but not running"
        //           echo "💡 Run 'code-server-service start' to start it"
        //       fi
        //       exit 0
        //   fi

        //   # Install code-server if not present
        //   echo "📦 Installing code-server..."

        //   # Check internet connectivity
        //   if ! ping -c 1 google.com >/dev/null 2>&1; then
        //       echo "❌ No internet connection. Cannot install code-server."
        //       echo "💡 Please ensure you have internet access and try again."
        //       exit 1
        //   fi`,
        //   description: "Checking if code-server is already installed..."
        // },
        // {
        //   name: "Update repositories",
        //   command: "apk update",
        //   description: "Updating package repositories..."
        // },
        {
          name: "Install basic dependencies",
          command: "apk add --no-cache nodejs npm curl wget git bash openssh",
          description: "Installing basic dependencies..."
        },
        {
          name: "Install build dependencies",
          command: "apk add --no-cache python3 py3-pip build-base linux-headers libstdc++ gcompat alpine-sdk libc6-compat krb5-dev",
          description: "Installing build dependencies..."
        },
        {
          name: "Create directories",
          command: "mkdir -p /opt /root/.config/openvscode-server /root/workspace /root/.local/share/code-server",
          description: "Creating required directories..."
        },
        // {
        //   name: "Detect architecture and download",
        //   command: `cd /opt && ARCH=$(uname -m) && case $ARCH in 
        //     x86_64) CODE_SERVER_ARCH="amd64";; 
        //     aarch64) CODE_SERVER_ARCH="arm64";; 
        //     armv7l) CODE_SERVER_ARCH="armv7";; 
        //     *) echo "Unsupported architecture: $ARCH" && exit 1;; 
        //   esac && echo "Downloading code-server for $CODE_SERVER_ARCH..." && wget -O code-server.tar.gz "https://github.com/gitpod-io/openvscode-server/releases/download/openvscode-server-v1.102.3/openvscode-server-v1.102.3-linux-\${CODE_SERVER_ARCH}.tar.gz"`,
        //   description: "Downloading code-server binary..."
        // },
        {
          name: "Detect architecture and download",
          command: `cd /opt && ARCH=$(uname -m) && case $ARCH in 
            x86_64) CODE_SERVER_ARCH="amd64";; 
            aarch64) CODE_SERVER_ARCH="arm64";; 
            armv7l) CODE_SERVER_ARCH="armv7";; 
            *) echo "Unsupported architecture: $ARCH" && exit 1;; 
          esac && echo "Downloading code-server for $CODE_SERVER_ARCH..." && wget -O code-server.tar.gz "http://192.168.2.1:8000/openvscode-server-v1.102.3-linux-\${CODE_SERVER_ARCH}.tar.gz"`,
          description: "Downloading code-server binary..."
        },
        {
          name: "Extract code-server",
          command: "cd /opt && tar -xzf code-server.tar.gz --strip-components=1 && rm code-server.tar.gz",
          description: "Extracting code-server..."
        },
        {
          name: "Setup code-server binary",
          command: "chmod +x /opt/code-server/bin/openvscode-server && mv /opt/code-server/node /opt/code-server/node.bak && ln -s /usr/bin/node /opt/code-server/node && ln -sf /opt/code-server/bin/openvscode-server /usr/local/bin/openvscode-server",
          description: "Setting up code-server binary..."
        },
        {
          name: "Create startup script",
          command: `cat > /usr/local/bin/start-code-server << 'EOF'
#!/bin/sh
export NODE_OPTIONS="--max-old-space-size=2048"
exec /opt/code-server/bin/openvscode-server \\
    --host 0.0.0.0 \\
    --port 4759 \\
    --without-connection-token \\
    --user-data-dir /root/.local/share/code-server \\
    --extensions-dir /root/.local/share/code-server/extensions \\
    /root/workspace
EOF
chmod +x /usr/local/bin/start-code-server`,
          description: "Creating startup script..."
        },
        {
          name: "Create service management script",
          command: `cat > /usr/local/bin/code-server-service << 'EOF'
#!/bin/sh
PIDFILE="/var/run/code-server.pid"
LOGFILE="/var/log/code-server.log"

case "$1" in
    start)
        if [ -f "$PIDFILE" ] && kill -0 $(cat "$PIDFILE") 2>/dev/null; then
            echo "code-server is already running"
            exit 1
        fi
        echo "Starting code-server..."
        mkdir -p /var/log
        nohup start-code-server > "$LOGFILE" 2>&1 &
        echo $! > "$PIDFILE"
        echo "code-server started with PID $(cat $PIDFILE)"
        ;;
    stop)
        if [ -f "$PIDFILE" ]; then
            PID=$(cat "$PIDFILE")
            if kill -0 "$PID" 2>/dev/null; then
                echo "Stopping code-server (PID: $PID)..."
                kill "$PID"
                rm -f "$PIDFILE"
                echo "code-server stopped"
            else
                echo "code-server is not running"
                rm -f "$PIDFILE"
            fi
        else
            echo "code-server is not running"
        fi
        ;;
    status)
        if [ -f "$PIDFILE" ] && kill -0 $(cat "$PIDFILE") 2>/dev/null; then
            echo "code-server is running (PID: $(cat $PIDFILE))"
        else
            echo "code-server is not running"
        fi
        ;;
esac
EOF
chmod +x /usr/local/bin/code-server-service`,
          description: "Creating service management script..."
        },
        {
          name: "Create development tools installer",
          command: `cat > /usr/local/bin/install-dev-tools << 'EOF'
#!/bin/sh
echo "Installing development tools..."
npm install -g typescript @types/node nodemon ts-node eslint prettier @capacitor/cli @ionic/cli create-react-app vite
pip3 install flask fastapi requests beautifulsoup4 jupyter
apk add --no-cache vim nano htop tree zip unzip rsync tmux screen
echo "Development tools installed successfully!"
EOF
chmod +x /usr/local/bin/install-dev-tools`,
          description: "Creating development tools installer..."
        },
        {
          name: "Create project templates",
          command: `mkdir -p /root/templates && cat > /root/templates/create-react-project.sh << 'EOF'
#!/bin/sh
PROJECT_NAME="$1"
if [ -z "$PROJECT_NAME" ]; then
    echo "Usage: $0 <project-name>"
    exit 1
fi
cd /root/workspace
npx create-react-app "$PROJECT_NAME" --template typescript
cd "$PROJECT_NAME"
npm install @types/react @types/react-dom
echo "React TypeScript project '$PROJECT_NAME' created successfully!"
EOF
chmod +x /root/templates/create-react-project.sh`,
          description: "Creating project templates..."
        },
        {
          name: "Setup profile",
          command: `cat > /root/.profile << 'EOF'
# Alpine Linux VS Code Environment Profile
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export HOME="/root"
export TERM="xterm-256color"
export SHELL="/bin/sh"
export USER="root"
export LOGNAME="root"
export LANG="C.UTF-8"
export LC_ALL="C.UTF-8"
export NODE_OPTIONS="--max-old-space-size=2048"

alias ll='ls -la'
alias la='ls -A'
alias l='ls -CF'
alias code='openvscode-server'
alias start-code='code-server-service start'
alias stop-code='code-server-service stop'
alias code-status='code-server-service status'
alias code-logs='code-server-service logs'

echo "🚀 Welcome to Alpine Linux VS Code Mobile Environment!"
echo "📋 Available commands: start-code, stop-code, code-status, install-dev-tools"
echo "🌐 Once started, access VS Code at: http://localhost:4759"
EOF`,
          description: "Setting up user profile..."
        }
      ];

      const totalSteps = setupSteps.length;
      let currentStep = 0;

      onProgress?.(0, "Starting code-server setup...", 0, totalSteps);

      for (const step of setupSteps) {
        currentStep++;
        
        onProgress?.(
          Math.round((currentStep / totalSteps) * 100),
          step.description,
          currentStep,
          totalSteps
        );

        try {
          console.log(`Executing step ${currentStep}/${totalSteps}: ${step.name}`);
          
          const result = await AlpineTerminal.exec({
            command: step.command,
            alpine: true,
          });

          // Check for early exit conditions
          if (result.output.includes("ALREADY_INSTALLED")) {
            onProgress?.(100, "Code-server is already installed!", totalSteps, totalSteps);
            return {
              success: true,
              message: "Code-server is already installed and configured",
              url: "http://localhost:8080"
            };
          }

          if (result.exitCode !== 0) {
            console.error(`Step ${currentStep} failed:`, result);
            return {
              success: false,
              message: `Setup failed at step ${currentStep} (${step.name}): ${result.error || 'Unknown error'}`
            };
          }

          console.log(`Step ${currentStep} completed successfully`);
          
          // Small delay between steps to prevent overwhelming the system
          await new Promise(resolve => setTimeout(resolve, 100));
          
        } catch (error) {
          console.error(`Error in step ${currentStep}:`, error);
          return {
            success: false,
            message: `Setup failed at step ${currentStep} (${step.name}): ${error}`
          };
        }
      }

      onProgress?.(100, "Code-server setup completed successfully!", totalSteps, totalSteps);
      
      return {
        success: true,
        message: "Code-server setup completed successfully! Run 'code-server-service start' to start the server.",
        url: "http://localhost:8080"
      };

    } catch (error) {
      return {
        success: false,
        message: `Failed to setup code-server: ${error}`
      };
    }
  }

  /**
   * Start code-server service
   */
  static async startCodeServer(): Promise<{ success: boolean; message: string; url?: string; pid?: string }> {
    if (!this.isInitialized) {
      throw new Error("Environment not initialized");
    }

    try {
      const serverCommaand = "/home/openvscode-server-v1.102.3-linux-arm64/bin/openvscode-server";
      const result = await AlpineTerminal.startProcess({
        // command: "code-server-service start",
        command: `${serverCommaand} --without-connection-token --port 4759`,
        alpine: true,
      });

      if (result.pid) {
        return {
          success: true,
          message: "Code-server started successfully",
          url: "http://localhost:4759",
          pid: result.pid
        };
      } else {
        return {
          success: false,
          message: `Failed to start code-server`
        };
      }
    } catch (error) {
      return {
        success: false,
        message: `Failed to start code-server: ${error}`
      };
    }
  }

  /**
   * Stop code-server service
   */
  static async stopCodeServer(): Promise<{ success: boolean; message: string }> {
    if (!this.isInitialized) {
      throw new Error("Environment not initialized");
    }

    try {
      const result = await AlpineTerminal.exec({
        command: "code-server-service stop",
        alpine: true,
      });

      return {
        success: result.exitCode === 0,
        message: result.exitCode === 0 ? "Code-server stopped successfully" : `Failed to stop code-server: ${result.error || result.output}`
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to stop code-server: ${error}`
      };
    }
  }

  /**
   * Get code-server status
   */
  static async getCodeServerStatus(): Promise<{ running: boolean; pid?: string; url?: string; message: string }> {
    if (!this.isInitialized) {
      return {
        running: false,
        message: "Environment not initialized"
      };
    }

    try {
      const result = await AlpineTerminal.exec({
        command: "code-server-service status",
        alpine: true,
      });

      const isRunning = result.output.includes("is running");
      const pidMatch = result.output.match(/PID (\d+)/);
      const pid = pidMatch ? pidMatch[1] : undefined;

      return {
        running: isRunning,
        pid,
        url: isRunning ? "http://localhost:4759" : undefined,
        message: result.output.trim()
      };
    } catch (error) {
      return {
        running: false,
        message: `Failed to check code-server status: ${error}`
      };
    }
  }

  // Private helper methods

  /**
   * Setup proot binary for the current platform
   */
  private static async setupProotBinary(): Promise<void> {
    try {
      // Check Alpine status to verify proot availability
      const alpineStatus = await AlpineTerminal.getAlpineStatus();

      if (!alpineStatus.prootAvailable) {
        throw new Error(
          "Proot libraries are not available. Please ensure the proot .so files are installed in android/app/src/main/jniLibs/ directories. See PROOT_INSTALLATION.md for details."
        );
      }

      console.log(`Proot binary available for ${alpineStatus.architecture}`);

      // Initialize Alpine environment if not already done
      console.log("Initializing Alpine Linux environment...");
      const initResult = await AlpineTerminal.initializeAlpine();
      if (!initResult.success) {
        throw new Error(`Failed to initialize Alpine: ${initResult.message}`);
      }

      console.log("Proot environment setup completed");
    } catch (error) {
      throw new Error(`Failed to setup proot binary: ${error}`);
    }
  }

  /**
   * Configure mount points for the environment
   */
  private static async configureMountPoints(
    customMountPoints: MountPoint[]
  ): Promise<MountPoint[]> {
    const defaultMountPoints: MountPoint[] = [
      {
        source: "/proc",
        target: "/proc",
        readonly: true,
      },
      {
        source: "/sys",
        target: "/sys",
        readonly: true,
      },
      {
        source: "/dev",
        target: "/dev",
        readonly: false,
      },
      {
        source: "/tmp",
        target: "/tmp",
        readonly: false,
      },
    ];

    // Add mobile-specific mount points
    const mobileMountPoints: MountPoint[] = [];

    if (Capacitor.isNativePlatform()) {
      // Mount mobile documents directory
      mobileMountPoints.push({
        source: "documents",
        target: "/mobile/documents",
        readonly: false,
      });

      // Mount mobile downloads directory
      mobileMountPoints.push({
        source: "downloads",
        target: "/mobile/downloads",
        readonly: false,
      });
    }

    return [...defaultMountPoints, ...mobileMountPoints, ...customMountPoints];
  }

  /**
   * Get default environment variables
   */
  private static getDefaultEnvironmentVariables(): Record<string, string> {
    return {
      PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
      HOME: "/root",
      TERM: "xterm-256color",
      SHELL: "sh",
      USER: "root",
      LOGNAME: "root",
      PWD: "/root",
      LANG: "C.UTF-8",
      LC_ALL: "C.UTF-8",
    };
  }

  /**
   * Get default package list for Alpine Linux
   */
  private static getDefaultPackageList(): string[] {
    return [
      "alpine-base",
      "alpine-keys",
      "apk-tools",
      "busybox",
      "ca-certificates",
      "libc-utils",
      "libcrypto3",
      "libssl3",
      "musl",
      "musl-utils",
      "scanelf",
      "ssl_client",
      "zlib",
    ];
  }

  /**
   * Initialize the proot environment
   */
  private static async initializeProotEnvironment(
    config: EnvironmentConfig
  ): Promise<void> {
    try {
      console.log("Initializing proot environment...");
      console.log(`Rootfs path: ${config.rootfsPath}`);
      console.log(`Mount points: ${config.mountPoints.length}`);
      console.log(
        `Environment variables: ${
          Object.keys(config.environmentVariables).length
        }`
      );

      // Test basic command execution to verify environment
      // try {
      //   const testResult = await AlpineTerminal.exec({
      //     command: 'echo "Environment test"',
      //     alpine: true,
      //   });

      //   console.log(JSON.stringify(testResult));

      //   if (testResult.exitCode !== 0) {
      //     throw new Error("Environment test failed");
      //   }

      //   console.log("Environment test passed:", testResult.output.trim());
      // } catch (testError) {
      //   console.log("Environment test failed, but continuing:", testError);
      // }

      // Initialize basic Alpine Linux setup
      try {
       const results = await AlpineTerminal.exec({
          command: "apk update",
          alpine: true,
        });
        console.log("Package repositories updated", JSON.stringify(results));
      } catch (updateError) {
        console.log("Failed to update package repositories:", updateError);
      }

      console.log("Proot environment initialized successfully");
    } catch (error) {
      throw new Error(`Failed to initialize proot environment: ${error}`);
    }
  }

  /**
   * Save environment configuration to file
   */
  private static async saveEnvironmentConfig(
    config: EnvironmentConfig
  ): Promise<void> {
    await Filesystem.writeFile({
      path: this.ENV_CONFIG_FILE,
      data: JSON.stringify(config, null, 2),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    });
  }

  /**
   * Get proot configuration for current platform
   */
  private static getProotConfig(): ProotConfig {
    const platform = Capacitor.getPlatform();

    // Determine architecture based on platform
    if (platform === "ios" || platform === "android") {
      return this.PROOT_CONFIGS["arm64"];
    }

    // Fallback to x86_64 for web/desktop testing
    return this.PROOT_CONFIGS["x86_64"];
  }

  /**
   * Ensure directory exists
   */
  private static async ensureDirectoryExists(path: string): Promise<void> {
    try {
      await Filesystem.mkdir({
        path,
        directory: Directory.Data,
        recursive: true,
      });
    } catch {
      // Directory might already exist, ignore error
    }
  }

  /**
   * Convert ArrayBuffer to base64
   */
  private static arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  /**
   * Initialize package manager database
   */
  private static async initializePackageManager(): Promise<void> {
    try {
      console.log("Initializing Alpine package manager...");

      // Import Alpine Terminal plugin

      // Create apk directories and configuration using Alpine Terminal
      const setupCommands = [
        "mkdir -p /var/cache/apk /var/lib/apk /etc/apk",
        'echo "https://dl-cdn.alpinelinux.org/alpine/v3.19/main" > /etc/apk/repositories',
        'echo "https://dl-cdn.alpinelinux.org/alpine/v3.19/community" >> /etc/apk/repositories',
      ];

      for (const command of setupCommands) {
        try {
          await AlpineTerminal.exec({
            command,
            alpine: true,
          });
        } catch (cmdError) {
          console.log(`Failed to execute: ${command}`, cmdError);
        }
      }

      // Update package index
      try {
        const updateResult = await AlpineTerminal.exec({
          command: "apk update",
          alpine: true,
        });

        if (updateResult.exitCode === 0) {
          console.log("Package repositories updated successfully");
        } else {
          console.log(
            "Package update returned non-zero exit code:",
            updateResult.exitCode
          );
        }
      } catch (updateError) {
        console.log("Failed to update package repositories:", updateError);
      }

      console.log("Package manager initialized");
    } catch (error) {
      console.error("Failed to initialize package manager:", error);
    }
  }

  /**
   * Set up basic system directories
   */
  private static async setupSystemDirectories(): Promise<void> {
    try {
      console.log("Setting up system directories...");

      const systemDirs = [
        "tmp",
        "var/tmp",
        "var/log",
        "var/run",
        "proc",
        "sys",
        "dev",
        "root/.cache",
        "root/.config",
      ];

      for (const dir of systemDirs) {
        await this.ensureDirectoryExists(
          `${this.currentConfig?.rootfsPath}/${dir}`
        );
      }

      console.log("System directories set up");
    } catch (error) {
      console.error("Failed to set up system directories:", error);
    }
  }

  /**
   * Initialize shell environment
   */
  private static async initializeShellEnvironment(): Promise<void> {
    try {
      console.log("Initializing shell environment...");

      // Create basic shell profile
      const shellProfile = `# Alpine Linux Shell Profile
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
export HOME="/root"
export TERM="xterm-256color"
export SHELL="/bin/sh"
export USER="root"
export LOGNAME="root"
export LANG="C.UTF-8"
export LC_ALL="C.UTF-8"

# Set up aliases
alias ll='ls -la'
alias la='ls -A'
alias l='ls -CF'

# Welcome message
echo "Welcome to Alpine Linux in VS Code Mobile Environment"
echo "Type 'apk --help' for package management help"
`;

      await Filesystem.writeFile({
        path: `${this.currentConfig?.rootfsPath}/root/.profile`,
        data: shellProfile,
        directory: Directory.Data,
        encoding: Encoding.UTF8,
      });

      console.log("Shell environment initialized");
    } catch (error) {
      console.error("Failed to initialize shell environment:", error);
    }
  }
}

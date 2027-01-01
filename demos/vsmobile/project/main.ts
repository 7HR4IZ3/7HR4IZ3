import { Capacitor } from "@capacitor/core";
import { FileSystemService } from "./services/filesystem";
import { RootfsManager } from "./services/rootfs-manager";
import { EnvironmentManager } from "./services/environment-manager";

interface SetupState {
  step: string;
  progress: number;
  message: string;
  error?: string;
  completed: boolean;
}

class VSCodeMobileSetup {
  private state: SetupState = {
    step: "initializing",
    progress: 0,
    message: "Initializing VS Code Mobile Environment...",
    completed: false,
  };

  private readonly CODE_SERVER_URL = "http://localhost:4759";
  private setupContainer: HTMLElement | null = null;

  constructor() {
    this.init();
  }

  private async init() {
    console.log("VS Code Mobile Environment starting...");
    console.log("Platform:", Capacitor.getPlatform());
    console.log("Native:", Capacitor.isNativePlatform());

    // Create and show setup UI
    this.createSetupUI();

    try {
      await this.runAutomaticSetup();
    } catch (error) {
      this.handleError(error as string);
    }
  }

  private createSetupUI() {
    const app = document.getElementById("app");
    if (!app) return;

    app.innerHTML = `
      <div id="setup-container" style="
        position: fixed;
        top: 20px;
        right: 20px;
        width: 320px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        z-index: 1000;
      ">
        <div style="
          background: rgba(255, 255, 255, 0.95);
          backdrop-filter: blur(10px);
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
          border: 1px solid rgba(0, 0, 0, 0.1);
          color: #333;
        ">
          <div id="progress-section">
            <div style="display: flex; align-items: center; margin-bottom: 12px;">
              <div id="loading-spinner" style="
                width: 16px;
                height: 16px;
                border: 2px solid #e0e0e0;
                border-top: 2px solid #007acc;
                border-radius: 50%;
                animation: spin 1s linear infinite;
                margin-right: 10px;
                flex-shrink: 0;
              "></div>
              <span id="step-text" style="font-weight: 500; font-size: 14px; color: #333;">Initializing...</span>
            </div>
            
            <div style="
              width: 100%; 
              height: 4px; 
              background: #f0f0f0; 
              border-radius: 2px; 
              overflow: hidden;
              margin-bottom: 8px;
            ">
              <div id="progress-bar" style="
                width: 0%; 
                height: 100%; 
                background: #007acc;
                transition: width 0.3s ease;
                border-radius: 2px;
              "></div>
            </div>

            <div style="font-size: 12px; color: #666; line-height: 1.4;">
              <span id="message-text">Initializing VS Code Mobile Environment...</span>
            </div>
          </div>

          <div id="error-section" style="display: none;">
            <div style="display: flex; align-items: center; margin-bottom: 12px;">
              <span style="font-size: 16px; margin-right: 8px;">⚠️</span>
              <span style="font-weight: 500; font-size: 14px; color: #d73a49;">Setup Failed</span>
            </div>
            <p id="error-message" style="margin: 0 0 12px 0; font-size: 12px; color: #666; line-height: 1.4;"></p>
            <button id="retry-button" style="
              width: 100%;
              padding: 8px 12px;
              background: #f6f8fa;
              border: 1px solid #d0d7de;
              border-radius: 6px;
              color: #24292f;
              font-size: 12px;
              font-weight: 500;
              cursor: pointer;
              transition: all 0.2s ease;
            " onmouseover="this.style.background='#f3f4f6'" 
               onmouseout="this.style.background='#f6f8fa'">
              Retry
            </button>
          </div>

          <div id="success-section" style="display: none;">
            <div style="display: flex; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 16px; margin-right: 8px;">✅</span>
              <span style="font-weight: 500; font-size: 14px; color: #28a745;">Ready!</span>
            </div>
            <div style="font-size: 12px; color: #666;">
              Loading VS Code...
            </div>
          </div>
        </div>
      </div>

      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        
        body {
          margin: 0;
          padding: 0;
          background: #f8f9fa;
          min-height: 100vh;
        }
        
        #setup-container {
          animation: slideIn 0.3s ease-out;
        }
        
        @keyframes slideIn {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      </style>
    `;

    this.setupContainer = document.getElementById("setup-container");

    // Add retry button event listener
    const retryButton = document.getElementById("retry-button");
    if (retryButton) {
      retryButton.addEventListener("click", () => {
        this.resetUI();
        this.runAutomaticSetup().catch((error) =>
          this.handleError(error as string)
        );
      });
    }
  }

  private updateUI() {
    const stepText = document.getElementById("step-text");
    const progressPercent = document.getElementById("progress-percent");
    const progressBar = document.getElementById("progress-bar");
    const messageText = document.getElementById("message-text");

    if (stepText) stepText.textContent = this.state.step;
    if (progressPercent)
      progressPercent.textContent = `${Math.round(this.state.progress)}%`;
    if (progressBar) progressBar.style.width = `${this.state.progress}%`;
    if (messageText) messageText.textContent = this.state.message;
  }

  private showError(error: string) {
    const progressSection = document.getElementById("progress-section");
    const errorSection = document.getElementById("error-section");
    const errorMessage = document.getElementById("error-message");

    if (progressSection) progressSection.style.display = "none";
    if (errorSection) errorSection.style.display = "block";
    if (errorMessage) errorMessage.textContent = error;
  }

  private showSuccess() {
    const progressSection = document.getElementById("progress-section");
    const successSection = document.getElementById("success-section");

    if (progressSection) progressSection.style.display = "none";
    if (successSection) successSection.style.display = "block";
  }

  private resetUI() {
    const progressSection = document.getElementById("progress-section");
    const errorSection = document.getElementById("error-section");
    const successSection = document.getElementById("success-section");

    if (progressSection) progressSection.style.display = "block";
    if (errorSection) errorSection.style.display = "none";
    if (successSection) successSection.style.display = "none";

    this.state = {
      step: "initializing",
      progress: 0,
      message: "Initializing VS Code Mobile Environment...",
      completed: false,
    };
    this.updateUI();
  }

  private async runAutomaticSetup() {
    try {
      // Step 1: Initialize File System
      this.updateState(
        5,
        "Initializing File System",
        "Setting up file system access..."
      );
      await FileSystemService.initialize();
      console.log("File system service initialized");

      // Step 2: Check Rootfs Status
      this.updateState(
        15,
        "Checking Alpine Linux",
        "Checking Alpine Linux installation..."
      );
      const rootfsStatus = await RootfsManager.checkRootfsStatus();
      console.log("Rootfs status:", rootfsStatus);

      // Step 3: Download Rootfs if needed
      if (!rootfsStatus.isDownloaded) {
        this.updateState(
          20,
          "Downloading Alpine Linux",
          "Downloading Alpine Linux rootfs..."
        );
        await RootfsManager.downloadRootfs((progress, status) => {
          this.updateState(
            20 + progress * 0.3,
            "Downloading Alpine Linux",
            status
          );
        });
        console.log("Alpine Linux downloaded");
      } else {
        console.log("Alpine Linux already downloaded");
      }

      // Step 4: Extract Rootfs if needed
      if (!rootfsStatus.isExtracted) {
        this.updateState(
          50,
          "Extracting Alpine Linux",
          "Extracting Alpine Linux rootfs..."
        );
        await RootfsManager.extractRootfs((progress, status) => {
          this.updateState(
            50 + progress * 0.2,
            "Extracting Alpine Linux",
            status
          );
        });
        console.log("Alpine Linux extracted");
      } else {
        console.log("Alpine Linux already extracted");
      }

      // Step 5: Initialize Environment
      this.updateState(
        70,
        "Initializing Environment",
        "Setting up proot environment..."
      );
      await EnvironmentManager.initializeEnvironment({
        onProgress: (progress, status) => {
          this.updateState(
            70 + progress * 0.15,
            "Initializing Environment",
            status
          );
        },
      });
      console.log("Environment initialized");

      // // Step 6: Setup Code Server
      // this.updateState(85, "Setting up VS Code Server", "Installing and configuring VS Code Server...");
      // const setupResult = await EnvironmentManager.setupCodeServerProgressive(
      //   (progress, status, step, totalSteps) => {
      //     this.updateState(85 + (progress * 0.1), "Setting up VS Code Server", `${status} (${step}/${totalSteps})`);
      //   }
      // );

      // if (!setupResult.success) {
      //   throw new Error(setupResult.message);
      // }
      // console.log("VS Code Server setup completed");

      // Step 7: Start Code Server
      this.updateState(
        85,
        "Starting VS Code Server",
        "Starting VS Code Server..."
      );
      const startResult = await EnvironmentManager.startCodeServer();

      if (!startResult.success) {
        throw new Error(startResult.message);
      }
      console.log("✅ VS Code Server started");

      // Step 8: Wait for VS Code to be ready
      this.updateState(
        90,
        "Waiting for VS Code",
        "Checking VS Code availability..."
      );
      await this.waitForVSCodeReady();

      // Step 9: Complete and Load VS Code
      this.updateState(100, "Setup Complete", "Loading VS Code Server...");
      this.state.completed = true;

      // Show success screen
      this.showSuccess();

      // Wait a moment then load VS Code in the app
      setTimeout(() => {
        console.log(`🌐 Loading VS Code at ${this.CODE_SERVER_URL}`);
        this.loadVSCodeInApp();
      }, 1000);
    } catch (error) {
      console.error("Setup failed:", error);
      throw error;
    }
  }

  private updateState(progress: number, step: string, message: string) {
    this.state.progress = Math.min(100, Math.max(0, progress));
    this.state.step = step;
    this.state.message = message;
    this.updateUI();
    console.log(`[${Math.round(this.state.progress)}%] ${step}: ${message}`);
  }

  private handleError(error: string) {
    console.error("Setup error:", error);
    this.state.error = error;
    this.showError(error);
  }

  private async waitForVSCodeReady(): Promise<void> {
    const maxAttempts = 30; // 30 attempts = 60 seconds max wait time
    const pollInterval = 2000; // 2 seconds between attempts
    let attempts = 0;

    return new Promise((resolve, reject) => {
      const checkVSCode = async () => {
        attempts++;

        this.updateState(
          90 + (attempts / maxAttempts) * 8, // Progress from 90% to 98%
          "Waiting for VS Code",
          `Checking VS Code availability... (${attempts}/${maxAttempts})`
        );

        try {
          console.log(
            `🔍 Polling VS Code server (attempt ${attempts}/${maxAttempts})`
          );

          // Use fetch with a timeout to check if VS Code is responding
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout per request

          const response = await fetch(this.CODE_SERVER_URL, {
            method: "HEAD", // Use HEAD to avoid downloading content
            signal: controller.signal,
            cache: "no-cache",
            mode: "cors",
          });

          clearTimeout(timeoutId);

          if (response.ok || response.status === 200) {
            console.log("✅ VS Code server is ready!");
            this.updateState(
              98,
              "VS Code Ready",
              "VS Code server is responding"
            );
            resolve();
            return;
          } else {
            console.log(
              `⚠️ VS Code server responded with status: ${response.status}`
            );
          }
        } catch (error) {
          console.log(`⚠️ VS Code server not ready yet: ${error}`);
        }

        if (attempts >= maxAttempts) {
          console.error(
            "❌ VS Code server failed to start within timeout period"
          );
          reject(
            new Error(
              `VS Code server did not become available after ${maxAttempts} attempts (${
                (maxAttempts * pollInterval) / 1000
              } seconds)`
            )
          );
          return;
        }

        // Schedule next check
        setTimeout(checkVSCode, pollInterval);
      };

      // Start the first check
      checkVSCode();
    });
  }

  private loadVSCodeInApp() {
    const app = document.getElementById("app");
    if (!app) return;

    // Hide the setup container with animation
    if (this.setupContainer) {
      this.setupContainer.style.animation = "slideOut 0.3s ease-in forwards";
      setTimeout(() => {
        if (this.setupContainer) {
          this.setupContainer.style.display = "none";
        }
      }, 300);
    }

    // Create VS Code iframe container
    const vscodeContainer = document.createElement("div");
    vscodeContainer.id = "vscode-container";
    vscodeContainer.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: #1e1e1e;
      z-index: 999;
      opacity: 0;
      transition: opacity 0.5s ease;
    `;

    // Create iframe for VS Code with mobile optimizations
    const iframe = document.createElement("iframe");
    iframe.src = this.CODE_SERVER_URL;
    iframe.style.cssText = `
      width: 100%;
      height: 100%;
      border: none;
      background: #1e1e1e;
    `;

    // Add mobile-specific iframe attributes
    iframe.setAttribute(
      "allow",
      "camera; microphone; geolocation; clipboard-read; clipboard-write"
    );
    iframe.setAttribute(
      "sandbox",
      "allow-same-origin allow-scripts allow-forms allow-popups allow-modals allow-downloads"
    );

    // Add loading indicator
    const loadingDiv = document.createElement("div");
    loadingDiv.id = "vscode-loading";
    loadingDiv.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      color: #cccccc;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      text-align: center;
      z-index: 1000;
    `;
    loadingDiv.innerHTML = `
      <div style="
        width: 32px;
        height: 32px;
        border: 3px solid #333;
        border-top: 3px solid #007acc;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 16px auto;
      "></div>
      <div style="font-size: 14px; font-weight: 500;">Loading VS Code...</div>
      <div style="font-size: 12px; opacity: 0.7; margin-top: 4px;">Please wait while the editor loads</div>
    `;

    let loadTimeout: NodeJS.Timeout;

    // Set a timeout for iframe loading (since we know VS Code is ready, this should be quick)
    loadTimeout = setTimeout(() => {
      console.warn("⏰ VS Code iframe loading timeout");
      loadingDiv.innerHTML = `
        <div style="color: #f48771;">
          <div style="font-size: 24px; margin-bottom: 12px;">⚠️</div>
          <div style="font-size: 14px; font-weight: 500;">Failed to load VS Code</div>
          <div style="font-size: 12px; opacity: 0.7; margin-top: 4px; margin-bottom: 16px;">
            VS Code server is running but failed to load in iframe<br>
            Server URL: ${this.CODE_SERVER_URL}
          </div>
          <button onclick="window.location.reload()" style="
            margin-top: 8px;
            padding: 8px 16px;
            background: #007acc;
            border: none;
            border-radius: 4px;
            color: white;
            font-size: 12px;
            cursor: pointer;
            margin-right: 8px;
          ">Restart App</button>
          <button onclick="window.open('${this.CODE_SERVER_URL}', '_system')" style="
            padding: 8px 16px;
            background: #28a745;
            border: none;
            border-radius: 4px;
            color: white;
            font-size: 12px;
            cursor: pointer;
          ">Open in Browser</button>
        </div>
      `;
    }, 15000); // 15 second timeout for iframe loading

    // Handle iframe load success
    iframe.onload = () => {
      clearTimeout(loadTimeout);
      console.log("✅ VS Code iframe loaded successfully");

      // Hide loading indicator with fade out
      loadingDiv.style.transition = "opacity 0.3s ease";
      loadingDiv.style.opacity = "0";
      setTimeout(() => {
        loadingDiv.style.display = "none";
      }, 300);

      // Add mobile-specific optimizations
      if (Capacitor.isNativePlatform()) {
        // Prevent zoom on double tap for better mobile experience
        iframe.style.touchAction = "manipulation";

        // Add viewport meta tag if not present
        let viewport = document.querySelector('meta[name="viewport"]');
        if (!viewport) {
          viewport = document.createElement("meta");
          viewport.setAttribute("name", "viewport");
          document.head.appendChild(viewport);
        }
        viewport.setAttribute(
          "content",
          "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no"
        );
      }
    };

    // Handle iframe error
    iframe.onerror = () => {
      clearTimeout(loadTimeout);
      console.error("❌ Failed to load VS Code iframe");
      loadingDiv.innerHTML = `
        <div style="color: #f48771;">
          <div style="font-size: 24px; margin-bottom: 12px;">⚠️</div>
          <div style="font-size: 14px; font-weight: 500;">Failed to load VS Code</div>
          <div style="font-size: 12px; opacity: 0.7; margin-top: 4px; margin-bottom: 16px;">
            Network error or iframe loading failed<br>
            Server URL: ${this.CODE_SERVER_URL}
          </div>
          <button onclick="window.location.reload()" style="
            margin-top: 8px;
            padding: 8px 16px;
            background: #007acc;
            border: none;
            border-radius: 4px;
            color: white;
            font-size: 12px;
            cursor: pointer;
            margin-right: 8px;
          ">Restart App</button>
          <button onclick="window.open('${this.CODE_SERVER_URL}', '_system')" style="
            padding: 8px 16px;
            background: #28a745;
            border: none;
            border-radius: 4px;
            color: white;
            font-size: 12px;
            cursor: pointer;
          ">Open in Browser</button>
        </div>
      `;
    };

    // Assemble the container
    vscodeContainer.appendChild(loadingDiv);
    vscodeContainer.appendChild(iframe);
    app.appendChild(vscodeContainer);

    // Fade in the VS Code container
    setTimeout(() => {
      vscodeContainer.style.opacity = "1";
    }, 100);

    // Add additional CSS for animations and mobile optimizations
    const additionalStyles = document.createElement("style");
    additionalStyles.textContent = `
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
      
      /* Mobile optimizations for VS Code iframe */
      #vscode-container iframe {
        -webkit-overflow-scrolling: touch;
        overflow: auto;
      }
      
      /* Prevent text selection on loading screen */
      #vscode-loading {
        -webkit-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
      }
      
      /* Ensure proper touch handling */
      body {
        -webkit-touch-callout: none;
        -webkit-user-select: none;
        -khtml-user-select: none;
        -moz-user-select: none;
        -ms-user-select: none;
        user-select: none;
        touch-action: manipulation;
      }
      
      /* Allow text selection within VS Code iframe */
      #vscode-container iframe {
        -webkit-user-select: auto;
        -moz-user-select: auto;
        -ms-user-select: auto;
        user-select: auto;
      }
    `;
    document.head.appendChild(additionalStyles);
  }
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  new VSCodeMobileSetup();
});

// Also initialize immediately if DOM is already loaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    new VSCodeMobileSetup();
  });
} else {
  new VSCodeMobileSetup();
}

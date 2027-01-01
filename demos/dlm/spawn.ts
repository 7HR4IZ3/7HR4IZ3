/** dlm starts its daemon as another process. Here it already runs in the page, and the same client talks to it. */
import { ApiClient } from "./project/api/client";
import type { AppPaths } from "./project/lib/paths";
export const ensureDaemon = async (paths: AppPaths) => new ApiClient(paths.socketPath);

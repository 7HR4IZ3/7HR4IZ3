import { project, Repo } from "./repo";
/** Snapshot's records live in files. Here they live with the made-up repository. */
export const shared = { repo: new Repo() };
export class MetadataStore {
  findWorkspaceMarkerFromCwd() { return null; }
  findProjectFromCwd() { return project; }
  resolveWorkspaceRef() { return { projectPath: project }; }
  mergeLockPath() { return ""; }
  listMergeSessions() { return shared.repo.sessions; }
}
export class GitService { currentBranch() { return "main"; } hasUncommittedChanges() { return false; } }
export const existsSync = () => false;

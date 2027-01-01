// Corners of OpenHub that this demo leaves out: tours, collections, releases, the library, picture export, badges. Their places in the pages stay empty.
const Nothing = () => null;
export default Nothing;
export { Nothing as BadgeCopy, Nothing as SaveLines, Nothing as CopyLinesImage, Nothing as RepoTours, Nothing as StaffPickTours, Nothing as NewReleases, Nothing as GitHubNetworkCard, Nothing as FollowedTags, Nothing as StartingPoints, Nothing as CollectionList };
export const useTourPick = () => null;
export const finishTourPick = () => {};
export const isTourStepPath = () => false;
/** An owner's page on GitHub's side of OpenHub; here, the same person's profile. */
export const ownerUrl = (login: string) => `/u/${login}`;
export const isGitHubLogin = () => false;

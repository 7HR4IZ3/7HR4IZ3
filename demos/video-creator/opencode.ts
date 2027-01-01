/** The paid writer is not here. Each time it would be asked, writer.ts answers in the same JSON. */
export const DEFAULT_STORY_MODEL = "stand-in";
export const generateWithOpenCode = async (): Promise<string> => { throw new Error("No story model in this page."); };
export const generateText = generateWithOpenCode, createOpenRouter = () => generateWithOpenCode;

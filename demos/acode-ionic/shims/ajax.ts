/** There is no network here. Acode's calls to its own plugin server go to whatever the demo put in place of it. */
type Options = { url?: string; data?: unknown; method?: string; responseType?: string };
export const shop: { answer: (path: string, options: Options) => Promise<unknown> | unknown } = { answer: () => { throw new Error("No connection"); } };
const call = async (url: string, options: Options = {}) => shop.answer(url.replace(/^https:\/\/acode\.app\/api\/?/, ""), options);
const ajax: any = (options: Options) => call(options.url!, options); ajax.get = (url: string, options: Options) => call(url, options); ajax.post = (url: string, options: Options) => call(url, { ...options, method: "POST" });
export default ajax;

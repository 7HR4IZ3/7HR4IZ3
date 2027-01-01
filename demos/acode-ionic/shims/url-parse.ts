/** url-parse, for the few fields Acode reads. */
export default function URLParse(url: string, query = false) {
  const [, protocol = "", rest = url] = /^([a-z]+:)?\/\/(.*)$/i.exec(url) ?? [], cut = rest.search(/[/?]/), host = cut < 0 ? rest : rest.slice(0, cut), [path, search = ""] = (cut < 0 ? "" : rest.slice(cut)).split("?"), at = host.lastIndexOf("@"), [username = "", password = ""] = at < 0 ? [] : host.slice(0, at).split(":"), [hostname, port = ""] = host.slice(at + 1).split(":");
  return { protocol, username, password, hostname, port, pathname: path, query: query ? Object.fromEntries(new URLSearchParams(search)) : search && `?${search}` };
}

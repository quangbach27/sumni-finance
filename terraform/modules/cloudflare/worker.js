// Proxies the API to its App Platform hostname. App Platform rejects or mishandles a custom Host
// header, and fetch() sends the hostname of the URL it is given.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    url.protocol = "https:";
    url.hostname = env.ORIGIN_HOST;
    url.port = "";

    const originRequest = new Request(url, request);
    // set() replaces whatever the client sent, so neither header can be forged.
    originRequest.headers.set("X-Origin-Secret", env.ORIGIN_SECRET);
    originRequest.headers.set("X-Client-IP", request.headers.get("CF-Connecting-IP") ?? "");

    return fetch(originRequest, { cache: "no-store" });
  },
};

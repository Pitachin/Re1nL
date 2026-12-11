import tracks from "./allowed-tracks.json";
import covers from "./allowed-covers.json";

const blogOrigins = new Set(["https://re1nl.com", "https://pitachin.github.io"]);
const previewOrigins = new Set(["http://localhost:1424", "http://127.0.0.1:1424"]);

function cors(request, preview) {
    const origin = request.headers.get("Origin");
    const headers = new Headers({ Vary: "Origin" });
    if (blogOrigins.has(origin) || (preview && previewOrigins.has(origin))) {
        headers.set("Access-Control-Allow-Origin", origin);
        headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Range");
        headers.set("Access-Control-Expose-Headers", "Accept-Ranges, Content-Length, Content-Range, ETag");
        headers.set("Access-Control-Max-Age", "3600");
    }
    return headers;
}

function byteRange(value, size) {
    const match = /^bytes=(\d*)-(\d*)$/i.exec(value);
    if (!match || (!match[1] && !match[2])) return null;
    if (!match[1]) {
        const length = Math.min(Number(match[2]), size);
        return length ? { offset: size - length, length } : null;
    }
    const offset = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    return offset <= end ? { offset, length: end - offset + 1 } : null;
}

export default {
    async fetch(request, env) {
        const headers = cors(request, env.MUSIC_LOCAL_PREVIEW === "true");
        const path = new URL(request.url).pathname;
        if (path === "/health") {
            return Response.json({ authorized: Object.keys(tracks).length, covers: Object.keys(covers).length }, { headers });
        }
        const isAudio = path.startsWith("/audio/");
        const isCover = path.startsWith("/covers/");
        if (!isAudio && !isCover) return new Response(null, { status: 404, headers });
        const allowed = isAudio ? tracks : covers;

        let key;
        try {
            key = decodeURIComponent(path.slice(isAudio ? "/audio/".length : 1));
        } catch {
            return new Response(null, { status: 400, headers });
        }
        if (!Object.hasOwn(allowed, key)) return new Response(null, { status: 404, headers });
        if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
        if (request.method !== "GET" && request.method !== "HEAD") {
            headers.set("Allow", "GET, HEAD, OPTIONS");
            return new Response(null, { status: 405, headers });
        }

        const expected = allowed[key];
        const isHead = request.method === "HEAD";
        const rangeHeader = !isHead && !request.headers.has("If-Range") && request.headers.get("Range");
        const range = rangeHeader ? byteRange(rangeHeader, expected.size) : undefined;
        if (rangeHeader && !range) {
            headers.set("Content-Range", `bytes */${expected.size}`);
            return new Response(null, { status: 416, headers });
        }
        const object = isHead ? await env.MUSIC_BUCKET.head(key) : await env.MUSIC_BUCKET.get(key, { range });

        if (object?.etag !== expected.etag || object?.size !== expected.size) {
            await object?.body?.cancel();
            return new Response(null, { status: 404, headers });
        }

        headers.set("Content-Type", isAudio ? "audio/mpeg" : "image/jpeg");
        headers.set("Accept-Ranges", "bytes");
        headers.set("ETag", object.httpEtag);
        headers.set("Cache-Control", "public, max-age=300");
        headers.set("X-Content-Type-Options", "nosniff");
        const partial = range && range.length < object.size;
        if (partial) {
            headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
        }
        headers.set("Content-Length", String(partial ? range.length : object.size));
        return new Response(isHead ? null : object.body, { status: partial ? 206 : 200, headers });
    },
};

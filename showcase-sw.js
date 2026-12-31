// Offline support for /showcase/. Only browsers that open the showcase ever install this.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.cache === 'reload') return;
  var path = url.pathname.replace(/\/index\.html$/, '/');
  e.respondWith(caches.match(path, { ignoreSearch: true, ignoreVary: true }).then(function (hit) {
    if (!hit) return fetch(req);
    var range = req.headers.get('range');
    if (!range) return hit;
    // iPad Safari asks for video and audio in pieces
    return hit.blob().then(function (b) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), start, end;
      if (m[1] === '') { start = Math.max(0, b.size - Number(m[2])); end = b.size - 1; }
      else { start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), b.size - 1) : b.size - 1; }
      return new Response(b.slice(start, end + 1), { status: 206, headers: {
        'Content-Type': hit.headers.get('Content-Type') || 'application/octet-stream',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + b.size,
        'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
    });
  }));
});

// Only /assets files missing from this deploy reach here (a page from an older build). Return a
// 404, not the app page, so the recovery in index.html can see the file is gone.
export default function handler(request, response) {
    response.setHeader('Cache-Control', 'no-store, max-age=0');
    response.setHeader('Content-Type', 'text/plain; charset=utf-8');
    response.status(404).send('Not found');
}

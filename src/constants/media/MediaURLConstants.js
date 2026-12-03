/** The Smyrna Ready Mix logo. It is in public/ with a fixed URL so index.html can preload it;
 *  a bundled import would get a hashed name. */
export const SRM_LOGO_URL = '/srm-logo.svg'

/** Sign-in background videos, one picked per visit. In public/ for the same reason as the logo:
 *  index.html names the file before the app loads. */
export const BACKGROUND_VIDEO_URLS = ['/videos/1.mp4', '/videos/2.mp4', '/videos/3.mp4', '/videos/4.mp4']

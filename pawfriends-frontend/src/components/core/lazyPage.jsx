import { use } from 'react'
import { isChunkError, reloadOnce } from './chunkReload'

// const Contact = lazyPage(() => import('./pages/Contact'))
// Like React.lazy (the page's file downloads the first time the page is opened), with two differences:
// - when the file cannot be downloaded the site reloads once by itself (see chunkReload.js);
// - a failed download is not remembered for ever: opening the page again later tries again,
//   so the site recovers by itself when the internet comes back.
export default function lazyPage(load, pick = m => m.default) {
  let promise = null;
  let failedAt = 0;

  function start() {
    failedAt = 0;
    promise = load().then(pick, error => {
      if (isChunkError(error) && reloadOnce()) return new Promise(() => {});   // reloading: keep showing "Loading"
      failedAt = Date.now();
      throw error;
    });
    promise.catch(() => {});   // the error is shown by the route's errorElement, not as an "unhandled" one
  }

  return function LazyPage(props) {
    // a failure is kept for 3 seconds (React renders again right after an error), then the next visit tries again
    if (!promise || (failedAt && Date.now() - failedAt > 3000)) start();
    const Page = use(promise);
    return <Page {...props} />;
  };
}

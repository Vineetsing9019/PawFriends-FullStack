// The buttons under a list read with usePaged().
//   <Pager list={list} />         "Load more (24 more)" adds the next rows under the ones shown
//   <Pager list={list} table />   admin tables: "Load more" on phones, Previous / "Page 2 of 5" / Next on wide screens
export default function Pager({ list, table = false }) {
  const { page, pages, hasMore, left, loadingMore, busy } = list;
  if (pages <= 1) return null;

  function go(n) {
    list.go(n);
    document.getElementById('main')?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="pf-pager">
      {hasMore &&
        <button type="button" className={'btn btn-outline-primary px-4' + (table ? ' d-md-none' : '')} onClick={list.more} disabled={loadingMore}>
          {loadingMore ? 'Loading…' : 'Load more (' + left + ' more)'}
        </button>}
      {table &&
        <nav className="d-none d-md-flex align-items-center justify-content-center gap-3" aria-label="Pages">
          <button type="button" className="btn btn-outline-secondary" onClick={() => go(page - 1)} disabled={page === 0 || busy}>Previous</button>
          <span className="small text-muted" aria-live="polite">Page {page + 1} of {pages}</span>
          <button type="button" className="btn btn-outline-secondary" onClick={() => go(page + 1)} disabled={!hasMore || busy}>Next</button>
        </nav>}
      {list.moreError && <p className="small text-danger mt-2 mb-0" role="alert">Could not load more. Please try again.</p>}
    </div>
  )
}

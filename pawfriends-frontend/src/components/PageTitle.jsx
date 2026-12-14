import { useEffect } from 'react'

// Title at the top of a page, with an optional line under it. Also sets the browser tab title.
export default function PageTitle({ title, text, children }) {
  useEffect(() => {
    if (typeof title === 'string') document.title = title + ' | Paw Friends';
  }, [title]);
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mt-4 mb-4">
      <div>
        <h2 className="mb-1">{title}</h2>
        {text && <p className="text-muted mb-0">{text}</p>}
      </div>
      {children && <div>{children}</div>}
    </div>
  )
}

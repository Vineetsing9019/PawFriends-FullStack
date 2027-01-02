import { useEffect } from 'react'

// Sets the browser tab title: "Pets · Animal Haven" (Home passes nothing: "Animal Haven · Free Pet Adoption")
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? title + ' · Animal Haven' : 'Animal Haven · Free Pet Adoption';
  }, [title]);
}

// The page's one <h1> (looks like a h2), with an optional line under it. Also sets the browser tab title.
export default function PageTitle({ title, text, children, tabTitle }) {
  usePageTitle(tabTitle || (typeof title === 'string' ? title : undefined));
  return (
    <div className="pf-title d-flex flex-wrap justify-content-between align-items-end gap-2">
      <div>
        <h1>{title}</h1>
        {text && <p className="text-muted mb-0">{text}</p>}
      </div>
      {children && <div>{children}</div>}
    </div>
  )
}

import { useEffect } from 'react'

// Sets the browser tab title: "Pets · Paw Friends" (Home passes nothing: "Paw Friends · Free Pet Adoption")
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? title + ' · Paw Friends' : 'Paw Friends · Free Pet Adoption';
  }, [title]);
}

// The page's one <h1> (looks like a h2), with an optional line under it. Also sets the browser tab title.
export default function PageTitle({ title, text, children, tabTitle }) {
  usePageTitle(tabTitle || (typeof title === 'string' ? title : undefined));
  return (
    <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mt-4 mb-4">
      <div>
        <h1 className="h2 mb-1">{title}</h1>
        {text && <p className="text-muted mb-0">{text}</p>}
      </div>
      {children && <div>{children}</div>}
    </div>
  )
}

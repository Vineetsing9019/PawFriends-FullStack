import { useEffect, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { api, thumbUrl, niceDate } from '../api'
import { useAuth } from '../auth'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import Empty from '../components/Empty'

export default function Stories() {
  const [stories, setStories] = useState(null);
  const { user, isAdmin } = useAuth();

  useEffect(() => { api('/stories').then(setStories).catch(() => setStories([])); }, []);
  if (!stories) return <Loading />;

  return (
    <div className="container">
      <PageTitle title="Happy stories" text="Written by the families who adopted.">
        {user && !isAdmin && <NavLink to="/write-story" className="btn btn-primary btn-sm">Write your story</NavLink>}
      </PageTitle>
      {stories.length === 0 ? <Empty title="No stories yet" text="Adopt a pet and write the first one!" /> :
        <div className="row g-3">
          {stories.map(s =>
            <div key={s.id} className="col-md-6">
              <div className="pf-story d-flex gap-3">
                <img src={thumbUrl(s.pet.imageUrl)} className="pf-thumb" alt={s.pet.name} width="72" height="72" loading="lazy" />
                <div>
                  <p className="mb-2">“{s.text}”</p>
                  <small className="text-muted">{s.userName}{s.userCity ? ', ' + s.userCity : ''} · adopted <NavLink to={'/pets/' + s.pet.id}>{s.pet.name}</NavLink> · {niceDate(s.createdAt)}</small>
                </div>
              </div>
            </div>
          )}
        </div>}
    </div>
  )
}

import { NavLink } from 'react-router-dom'
import { thumbUrl, niceDate } from '../api'
import { useAuth } from '../auth'
import PageTitle from '../components/PageTitle'
import Loading from '../components/Loading'
import { useLive } from '../components/core/useLive'
import Empty from '../components/Empty'

export default function Stories() {
  const [list, error] = useLive('/stories');
  const { user, isAdmin } = useAuth();

  if (!list && !error) return <Loading />;
  const stories = list || [];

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
                <img src={thumbUrl(s.pet?.imageUrl)} className="pf-thumb" alt={s.pet?.name || ''} width="72" height="72" loading="lazy" />
                <div>
                  <p className="mb-2">“{s.text}”</p>
                  <small className="text-muted">{s.userName}{s.userCity ? ', ' + s.userCity : ''}{s.pet && <> · adopted <NavLink to={'/pets/' + s.pet.id}>{s.pet.name}</NavLink></>} · {niceDate(s.createdAt)}</small>
                </div>
              </div>
            </div>
          )}
        </div>}
    </div>
  )
}

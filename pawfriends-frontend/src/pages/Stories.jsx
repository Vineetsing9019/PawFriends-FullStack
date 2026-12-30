import { NavLink } from 'react-router-dom'
import { thumbUrl, niceDate } from '../api'
import { useAuth } from '../auth'
import PageTitle from '../components/PageTitle'
import { ListSkeleton } from '../components/core/CardSkeleton'
import { usePaged } from '../components/core/usePaged'
import Empty, { LoadError } from '../components/Empty'
import Pager from '../components/Pager'
import WhatsAppLink from '../components/WhatsAppLink'
import { waShare, storyShareText } from '../whatsapp'

// Stories written by adopters, 12 at a time
export default function Stories() {
  const list = usePaged('/stories', { size: 12, live: true, saveFirst: true });
  const { user, isAdmin } = useAuth();
  const stories = list.items;
  const canWrite = user && !isAdmin;

  return (
    <div className="container">
      <PageTitle title="Happy stories" text="Written by the families who adopted.">
        {canWrite && stories.length > 0 && <NavLink to="/write-story" className="btn btn-primary">Write your story</NavLink>}
      </PageTitle>
      {list.loading ? <ListSkeleton count={4} text="Loading stories" />
        : list.error && stories.length === 0 ? <LoadError what="the stories" error={list.error} onRetry={list.reload} />
        : stories.length === 0
        ? <Empty icon="💬" title="No stories yet" text="Adopt a pet and write the first one."
          linkTo={canWrite ? '/write-story' : '/pets'} linkText={canWrite ? 'Write your story' : 'Find a pet'} />
        : <>
          <div className={'row g-3 pf-list' + (list.busy ? ' is-busy' : '')}>
            {stories.map(s =>
              <div key={s.id} className="col-md-6">
                <div className="pf-story d-flex gap-3">
                  <img src={thumbUrl(s.pet?.imageUrl)} className="pf-thumb" alt={s.pet?.name || ''} width="72" height="72" loading="lazy" />
                  <div>
                    <p className="mb-2">“{s.text}”</p>
                    <small className="text-muted">{s.userName}{s.userCity ? ', ' + s.userCity : ''}{s.pet && <> · adopted <NavLink to={'/pets/' + s.pet.id}>{s.pet.name}</NavLink></>} · {niceDate(s.createdAt)}</small>
                    <div className="mt-2"><WhatsAppLink href={waShare(storyShareText(s))} aria-label="Share this story on WhatsApp">Share</WhatsAppLink></div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <Pager list={list} />
        </>}
    </div>
  )
}

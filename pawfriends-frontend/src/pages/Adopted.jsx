import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { niceDate } from '../api'
import PetPhoto from '../components/PetPhoto'
import PageTitle from '../components/PageTitle'
import CardSkeleton from '../components/core/CardSkeleton'
import { useLive } from '../components/core/useLive'
import { usePaged } from '../components/core/usePaged'
import Empty, { LoadError } from '../components/Empty'
import Pager from '../components/Pager'
import WhatsAppLink from '../components/WhatsAppLink'
import { waShare, adoptedShareText } from '../whatsapp'

const COLS = 'col-12 col-sm-6 col-lg-4 col-xl-3';
const day = p => new Date(p.adoptedDate || 0).getTime();

// Pets that already found a home, 12 at a time (the newest adoption first)
export default function Adopted() {
  const [type, setType] = useState('');
  const [categoryList] = useLive('/categories');
  // every type: the list made for this page. One type: the pet search does the filtering (status ADOPTED).
  const list = usePaged(type ? '/pets' : '/pets/adopted', {
    size: 12,
    live: true,
    saveFirst: !type,
    query: type ? { status: 'ADOPTED', category: type } : {},
    filter: type ? p => p.status === 'ADOPTED' && p.category?.name === type : undefined,
    verify: type ? p => p.status === 'ADOPTED' && p.category?.name === type : p => p.status === 'ADOPTED',
    sort: (a, b) => day(b) - day(a),
  });
  const pets = list.items;
  const title = list.loading || (list.error && !pets.length) ? 'Pets that found a home' : `${list.total} ${list.total === 1 ? 'pet' : 'pets'} found a home`;

  return (
    <div className="container">
      <PageTitle tabTitle="Adopted pets" title={title} text="Every one of them was adopted for free through Animal Haven.">
        <select className="form-select" aria-label="Animal type" value={type} onChange={e => setType(e.target.value)}>
          <option value="">All types</option>
          {(categoryList || []).map(c => <option key={c.id}>{c.name}</option>)}
        </select>
      </PageTitle>
      {list.loading ? <CardSkeleton count={8} cols={COLS} />
        : list.error && pets.length === 0 ? <LoadError what="the adopted pets" error={list.error} onRetry={list.reload} />
        : pets.length === 0
        ? <Empty icon="🏡" title={type ? 'No ' + type.toLowerCase() + ' adopted yet' : 'No adopted pets yet'} text="The next happy ending could be yours." linkTo="/pets" linkText="Adopt a pet" />
        : <>
          <div className={'row g-3 pf-list' + (list.busy ? ' is-busy' : '')}>
            {pets.map(p =>
              <div key={p.id} className={COLS}>
                <div className="card h-100 pf-card">
                  <PetPhoto image={p.imageUrl} alt={p.name} className="pf-photo-card" />
                  <div className="card-body">
                    <h2 className="h5 card-title mb-0">{p.name} <span className="badge text-bg-primary ms-1">ADOPTED</span></h2>
                    <p className="text-muted small mb-2">{[p.breed, p.category?.name].filter(Boolean).join(' · ')}</p>
                    <dl className="pf-facts small mb-3">
                      <dt>Adopted by</dt><dd>{p.adoptedByName}{p.adoptedByCity ? ', ' + p.adoptedByCity : ''}</dd>
                      <dt>Date</dt><dd>{niceDate(p.adoptedDate)}</dd>
                    </dl>
                    <div className="d-flex flex-wrap gap-2">
                      <NavLink to={'/pets/' + p.id} className="btn btn-outline-primary btn-sm">View {p.name}</NavLink>
                      <WhatsAppLink href={waShare(adoptedShareText(p))} aria-label={'Share ' + p.name + ' on WhatsApp'}>Share</WhatsAppLink>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <Pager list={list} />
          <div className="text-center mt-4"><NavLink to="/pets" className="btn btn-warning fw-semibold">Adopt the next one</NavLink></div>
        </>}
    </div>
  )
}

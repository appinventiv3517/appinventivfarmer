import { useState } from 'react';
import { SearchBox } from '@/d3/ui/SearchBox';
import { Screen, PageTitle } from '../../layout/Screen';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/Blocks';
import { MANAGED_DIDIS } from '../../data/fm';
import { DidiRow } from './DidiRow';
import f from '../home/FmHome.module.css';
import s from './Fm.module.css';

/** Every Kisani Didi who reports to the Farm Manager. */
export default function Didis() {
  const [q, setQ] = useState('');
  const x = q.trim().toLowerCase();
  const list = MANAGED_DIDIS.filter((d) => !x || `${d.name} ${d.id} ${d.village} ${d.phone}`.toLowerCase().includes(x));
  return (
    <Screen title="Kisani Didis" backTo="/home">
      <PageTitle kicker={`${MANAGED_DIDIS.length} report to you`} title="Kisani Didis" />
      <div className={s.form}>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, ID or village" label="Search Kisani Didis" />
      </div>
      {list.length ? (
        <ul className={`${f.didis} ${s.listTop}`}>
          {list.map((d) => (
            <DidiRow key={d.id} d={d} />
          ))}
        </ul>
      ) : (
        <EmptyState animation="search" title="No Kisani Didi found" body={`Nothing matches “${q}”.`} action={<Button variant="secondary" onClick={() => setQ('')}>Clear search</Button>} compact />
      )}
    </Screen>
  );
}

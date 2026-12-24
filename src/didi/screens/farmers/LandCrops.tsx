import { Navigate, useParams } from 'react-router-dom';
import { MapPin, MapPinOff } from 'lucide-react';
import { Screen, PageTitle } from '../../layout/Screen';
import { StatusTag } from '../../ui/Blocks';
import { useLands } from '../../store';
import { farmerById } from '../../data/farmers';
import { LAND_STATUS_LABEL, LAND_STATUS_TONE, landStatus } from '../../data/lands';
import { to } from '../../paths';
import s from './Farmers.module.css';

/** Crops on this plot: every crop the plot grows this season, with its share of the land. */
export default function LandCrops() {
  const { id = '', land: landId } = useParams();
  const f = farmerById(id);
  const land = useLands(f).find((l) => l.id === landId);
  if (!f || !land?.crop) return <Navigate to={to(f ? `/farmers/${f.id}?tab=land` : '/farmers')} replace />;
  const st = landStatus(land);
  const crops = land.crops ?? [{ name: land.crop.name, acres: land.areaAcres }];
  return (
    <Screen title="Crops on this plot" backTo={`/farmers/${f.id}?tab=land`}>
      <div className={s.cropsTitle}>
        <PageTitle title="Crops on this plot" />
      </div>
      <div className={s.cropsPage}>
        <div className={s.plotCard}>
          <div className={s.landTop}>
            <strong>{land.name}</strong>
            <StatusTag tone={LAND_STATUS_TONE[st]} icon={st === 'none' ? <MapPinOff aria-hidden /> : <MapPin aria-hidden />}>
              {LAND_STATUS_LABEL[st]}
            </StatusTag>
          </div>
          <p>
            {land.areaAcres} acres · {land.ownership}
          </p>
        </div>
        <section className={s.season}>
          <h3>
            {land.crop.season}
            <span>
              {crops.length} {crops.length === 1 ? 'crop' : 'crops'}
            </span>
          </h3>
          <ul>
            {crops.map((c) => (
              <li key={c.name}>
                {c.name}
                <span>{c.acres.toFixed(2)} ac</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Screen>
  );
}

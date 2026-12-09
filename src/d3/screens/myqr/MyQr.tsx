import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Info } from 'lucide-react';
import { useStore } from '@/services/store';
import { DEFAULT_PROFILE } from '@/data/people';
import { initials } from '@/lib/format';
import { farmerQrText, qrMatrix, qrPath } from '@/lib/qr';
import { Screen, PageTitle } from '../../layout/Screen';
import { Note } from '../../ui/Blocks';
import { SPRING_SOFT } from '../../motion/tokens';
import s from './MyQr.module.css';

/** The farmer's own QR code, holding their farmer ID, for a Kisani Didi to scan. Same card as the Kisani Didi app's. */
export default function MyQr() {
  const profile = useStore((st) => st.profile);
  const photo = useStore((st) => st.profileDetails.photo);
  // Profiles saved before farmer IDs existed fall back to the same rule used at sign-up.
  const farmerId = profile.farmerId ?? (profile.phone === DEFAULT_PROFILE.phone ? DEFAULT_PROFILE.farmerId! : `KU-F-${profile.phone.slice(-5)}`);
  const { d, size } = useMemo(() => qrPath(qrMatrix(farmerQrText(farmerId))), [farmerId]);
  return (
    <Screen title="My QR code" backTo="/home">
      <PageTitle kicker="Farmer" title="My QR code" />
      <div className={s.page}>
        <motion.div className={s.card} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={SPRING_SOFT}>
          <div className={s.who}>
            <span className={s.avatar} aria-hidden>
              {photo ? <img src={photo} alt="" /> : initials(profile.name)}
            </span>
            <span className={s.whoText}>
              <strong>{profile.name}</strong>
              <small>
                {profile.village}, {profile.district}
              </small>
            </span>
          </div>
          <div className={s.qr}>
            <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`QR code for farmer ID ${farmerId}`} shapeRendering="crispEdges">
              <rect width={size} height={size} fill="#fff" />
              <path d={d} fill="#1f1a17" />
            </svg>
          </div>
          <div className={s.id}>
            <small>Farmer ID</small>
            <strong>{farmerId}</strong>
          </div>
        </motion.div>
        <Note tone="info" icon={<Info aria-hidden />}>
          Show this code to your Kisani Didi when she visits. Turn up your screen brightness if it doesn’t scan.
        </Note>
      </div>
    </Screen>
  );
}

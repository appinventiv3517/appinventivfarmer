import partnerLogoUrl from '../assets/kisani-partner-logo.webp';

export const PARTNER_LOGO_ALT = 'Kisani Partner: From Waste to Wealth, for Farmers’ Health';

/** Kisani Partner logo (client artwork): the Kisani Urjaa pickaxe “K” with the Partner wordmark. Needs a light surface. */
export function PartnerLogo({ height = 160, className }: { height?: number; className?: string }) {
  return <img src={partnerLogoUrl} alt={PARTNER_LOGO_ALT} className={className} style={{ height, width: 'auto' }} draggable={false} />;
}

export { partnerLogoUrl };

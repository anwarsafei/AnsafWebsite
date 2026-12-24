import type { Locale } from './routes';

const en = {
  'nav.work': 'Work',
  'nav.services': 'Services',
  'nav.about': 'About',
  'hero.title': 'Step inside what we build.',
  'hero.lead': 'Hands-on VR and AR for schools and universities.',
  'cta.work': 'See our work',
  'cta.whatsapp': 'WhatsApp us',
};

export type UiKey = keyof typeof en;

const id: Record<UiKey, string> = {
  'nav.work': 'Karya',
  'nav.services': 'Layanan',
  'nav.about': 'Tentang',
  'hero.title': 'Masuk ke dunia yang kami bangun.',
  'hero.lead': 'VR dan AR interaktif untuk sekolah dan universitas.',
  'cta.work': 'Lihat karya kami',
  'cta.whatsapp': 'WhatsApp kami',
};

export const ui: Record<Locale, Record<UiKey, string>> = { en, id };

export function t(locale: Locale, key: UiKey): string {
  return ui[locale][key];
}

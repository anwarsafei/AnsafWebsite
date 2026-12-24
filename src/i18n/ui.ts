import type { Locale } from './routes';

const en = {
  'nav.work': 'Work',
  'nav.services': 'Services',
  'nav.about': 'About',
  'hero.title': 'Step inside what we build.',
  'hero.lead': 'Hands-on VR and AR for schools and universities.',
  'cta.work': 'See our work',
  'cta.whatsapp': 'WhatsApp us',
  'nav.main': 'Main menu',
  'nav.language': 'Language',
  'nav.skip': 'Skip to content',
  'clients.title': 'Clients',
  'footer.place': 'Ansaf Studio, Yogyakarta, Indonesia',
  'home.title': 'Ansaf Studio | VR and AR studio in Yogyakarta',
  'home.description':
    'Ansaf Studio in Yogyakarta makes hands-on VR and AR for schools and universities, along with mobile apps, websites and AI integration.',
  'doorway.alt': 'The large A of the Ansaf logo as a doorway. Inside, a person in a VR headset reaches for a floating triangle.',
  'doorway.choose': 'Choose a world',
  'doorway.learning': 'Learning',
  'doorway.heritage': 'Heritage',
  'doorway.training': 'Training',
  'doorway.underwater': 'Underwater',
  'doorway.open': 'See',
  'doorway.pause': 'Pause',
  'doorway.play': 'Play',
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
  'nav.main': 'Menu utama',
  'nav.language': 'Bahasa',
  'nav.skip': 'Langsung ke isi',
  'clients.title': 'Klien',
  'footer.place': 'Ansaf Studio, Yogyakarta, Indonesia',
  'home.title': 'Ansaf Studio | Studio VR dan AR di Yogyakarta',
  'home.description':
    'Ansaf Studio di Yogyakarta membuat VR dan AR interaktif untuk sekolah dan universitas, juga aplikasi seluler, website, dan integrasi AI.',
  'doorway.alt': 'Huruf A besar dari logo Ansaf sebagai pintu masuk. Di dalamnya, seseorang memakai headset VR meraih segitiga yang melayang.',
  'doorway.choose': 'Pilih dunia',
  'doorway.learning': 'Belajar',
  'doorway.heritage': 'Warisan',
  'doorway.training': 'Pelatihan',
  'doorway.underwater': 'Bawah laut',
  'doorway.open': 'Lihat',
  'doorway.pause': 'Jeda',
  'doorway.play': 'Putar',
};

export const ui: Record<Locale, Record<UiKey, string>> = { en, id };

export function t(locale: Locale, key: UiKey): string {
  return ui[locale][key];
}

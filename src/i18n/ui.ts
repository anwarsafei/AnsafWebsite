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
  'work.title': 'Work',
  'work.lead': 'VR and AR you can pick up, walk through and practise with.',
  'work.description': 'VR and AR projects by Ansaf Studio: learning apps, training simulations, heritage, property and campaigns.',
  'work.filter': 'Filter projects',
  'work.one': 'project',
  'work.many': 'projects',
  'category.all': 'All',
  'category.education': 'Education',
  'category.training': 'Training',
  'category.heritage': 'Heritage',
  'category.property-retail': 'Property and retail',
  'category.campaigns': 'Campaigns',
  'project.client': 'Client',
  'project.year': 'Year',
  'project.ask': 'Ask about a project like this',
  'project.next': 'Next project',
  'project.all': 'See all work',
  'project.more': 'More projects',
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
  'work.title': 'Karya',
  'work.lead': 'VR dan AR yang bisa dipegang, dijelajahi, dan dipakai berlatih.',
  'work.description': 'Proyek VR dan AR dari Ansaf Studio: aplikasi belajar, simulasi pelatihan, warisan budaya, properti, dan kampanye.',
  'work.filter': 'Saring proyek',
  'work.one': 'proyek',
  'work.many': 'proyek',
  'category.all': 'Semua',
  'category.education': 'Edukasi',
  'category.training': 'Pelatihan',
  'category.heritage': 'Warisan budaya',
  'category.property-retail': 'Properti dan ritel',
  'category.campaigns': 'Kampanye',
  'project.client': 'Klien',
  'project.year': 'Tahun',
  'project.ask': 'Tanyakan proyek seperti ini',
  'project.next': 'Proyek berikutnya',
  'project.all': 'Lihat semua karya',
  'project.more': 'Proyek lainnya',
};

export const ui: Record<Locale, Record<UiKey, string>> = { en, id };

export function t(locale: Locale, key: UiKey): string {
  return ui[locale][key];
}

/** "VR", "AR", or "VR and AR" in the page's language. */
export function techLabel(locale: Locale, tech: readonly string[]): string {
  return tech.join(locale === 'en' ? ' and ' : ' dan ');
}

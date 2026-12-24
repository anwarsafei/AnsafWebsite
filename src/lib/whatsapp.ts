import type { Locale } from '../i18n/routes';

const NUMBER = '6285728657822';

const messages: Record<Locale, { general: string; project: (title: string) => string }> = {
  en: {
    general: "Hello Ansaf Studio, I'd like to talk about a VR or AR project.",
    project: (title) =>
      `Hello Ansaf Studio, I saw ${title} on your website and would like to discuss something similar.`,
  },
  id: {
    general: 'Halo Ansaf Studio, saya ingin berdiskusi tentang proyek VR atau AR.',
    project: (title) =>
      `Halo Ansaf Studio, saya melihat ${title} di website Anda dan ingin berdiskusi tentang proyek serupa.`,
  },
};

/** Opens a chat with the studio, with a first message in the visitor's language. */
export function whatsappUrl(locale: Locale, projectTitle?: string): string {
  const message = projectTitle ? messages[locale].project(projectTitle) : messages[locale].general;
  return `https://wa.me/${NUMBER}?text=${encodeURIComponent(message)}`;
}

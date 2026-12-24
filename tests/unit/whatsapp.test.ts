import { expect, test } from 'vitest';
import { whatsappUrl } from '../../src/lib/whatsapp';

const text = (url: string) => new URL(url).searchParams.get('text');

test('links open a chat with the studio number', () => {
  expect(whatsappUrl('en')).toMatch(/^https:\/\/wa\.me\/6285728657822\?text=/);
});

test('the general message is in the visitor language', () => {
  expect(text(whatsappUrl('en'))).toBe("Hello Ansaf Studio, I'd like to talk about a VR or AR project.");
  expect(text(whatsappUrl('id'))).toBe('Halo Ansaf Studio, saya ingin berdiskusi tentang proyek VR atau AR.');
});

test('a project title reaches the message whole, including & # and quotes', () => {
  expect(text(whatsappUrl('en', 'Tools & "Bolts" #1'))).toBe(
    'Hello Ansaf Studio, I saw Tools & "Bolts" #1 on your website and would like to discuss something similar.',
  );
  expect(text(whatsappUrl('id', 'AR Otak'))).toBe(
    'Halo Ansaf Studio, saya melihat AR Otak di website Anda dan ingin berdiskusi tentang proyek serupa.',
  );
});

import type { Metadata, Viewport } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/fraunces/600.css';
import '@fontsource/noto-music/400.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Quintes',
  description: "Aide à la composition : cycle des quintes, toutes les gammes, partition, accords et progressions.",
};

export const viewport: Viewport = {
  themeColor: '#12110f',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}

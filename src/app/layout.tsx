import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
});

const stripInjectedAttributes = `
(() => {
  const attrs = [
    'bis_skin_checked',
    'fdprocessedid',
    'cz-shortcut-listen',
    'data-gr-ext-installed',
    'data-lt-installed',
    'data-new-gr-c-s-check-loaded',
  ];

  const clean = (node) => {
    if (!node || node.nodeType !== 1) return;

    for (const attr of attrs) {
      if (node.hasAttribute(attr)) node.removeAttribute(attr);
    }

    if (node.querySelectorAll) {
      for (const attr of attrs) {
        node
          .querySelectorAll('[' + attr + ']')
          .forEach((el) => el.removeAttribute(attr));
      }
    }
  };

  clean(document.documentElement);

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') {
        mutation.target.removeAttribute(mutation.attributeName);
      } else {
        mutation.addedNodes.forEach(clean);
      }
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: attrs,
    childList: true,
    subtree: true,
  });

  window.addEventListener(
    'load',
    () => {
      clean(document.documentElement);
      window.setTimeout(() => observer.disconnect(), 3000);
    },
    { once: true },
  );
})();
`;

import { ThemeProvider } from '@/components/ThemeProvider';
import { Analytics } from '@vercel/analytics/next';

export const metadata: Metadata = {
  title: 'Mohamad Dwi Rezky Desyafa - Portfolio',
  description: 'Backend & AI Engineer Portfolio',
  icons: {
    icon: '/assets/icon.svg',
  },
  alternates: {
    types: {
      'application/rss+xml': '/feed.xml',
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang='en' className='scroll-smooth' suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased text-gray-900 bg-white dark:bg-[#0a0a0a] dark:text-gray-100 min-h-screen overflow-x-hidden`}
      >
        <Script
          id='strip-injected-extension-attributes'
          strategy='beforeInteractive'
          dangerouslySetInnerHTML={{ __html: stripInjectedAttributes }}
        />
        <ThemeProvider
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}

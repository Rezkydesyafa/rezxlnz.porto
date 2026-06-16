import { Mail, MapPin } from 'lucide-react';
import { getSiteSettings } from '@/lib/content/home';
import { getServerDictionary } from '@/lib/i18n-server';
import ContactForm from './ContactForm';

export const metadata = {
  title: 'Contact - Mohamad Dwi Rezky Desyafa',
  description: 'Get in touch about projects, roles, or collaboration.',
};

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const [settings, t] = await Promise.all([
    getSiteSettings(),
    getServerDictionary(),
  ]);

  return (
    <div className='flex flex-col lg:flex-row gap-12 lg:gap-16 pb-20'>
      {/* Main */}
      <div className='flex-1 max-w-2xl flex flex-col gap-10'>
        <div className='flex flex-col gap-2'>
          <h1 className='text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-50'>
            {t.contactPage.title}
          </h1>
          <p className='text-sm font-light text-gray-500 dark:text-gray-400 leading-relaxed'>
            {t.contactPage.subtitle}
          </p>
        </div>

        <ContactForm />
      </div>

      {/* Aside */}
      <aside className='w-full lg:w-48 xl:w-56 shrink-0 flex flex-col gap-8 lg:mt-2'>
        <div className='flex flex-col gap-6 lg:items-end'>
          <div className='flex flex-col gap-3 lg:items-end'>
            <h3 className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
              {t.contactPage.reach_me}
            </h3>
            <nav className='flex flex-col gap-2.5 text-xs lg:text-right'>
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className='flex items-center lg:justify-end gap-2 group text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                >
                  <Mail className='w-3.5 h-3.5 opacity-60 group-hover:opacity-100 transition-opacity' />
                  <span>{settings.email}</span>
                </a>
              )}
              {settings.location && (
                <span className='flex items-center lg:justify-end gap-2 text-gray-500 dark:text-gray-400'>
                  <MapPin className='w-3.5 h-3.5 opacity-60' />
                  <span>{settings.location}</span>
                </span>
              )}
            </nav>
          </div>

          {(settings.github_url ||
            settings.linkedin_url ||
            settings.instagram_url) && (
            <div className='flex flex-col gap-3 lg:items-end'>
              <h3 className='text-[10px] font-mono tracking-widest uppercase text-gray-400 dark:text-gray-500'>
                {t.contactPage.elsewhere}
              </h3>
              <nav className='flex flex-col gap-2.5 text-xs lg:text-right'>
                {settings.github_url && (
                  <a
                    href={settings.github_url}
                    target='_blank'
                    rel='noreferrer'
                    className='text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                  >
                    GitHub
                  </a>
                )}
                {settings.linkedin_url && (
                  <a
                    href={settings.linkedin_url}
                    target='_blank'
                    rel='noreferrer'
                    className='text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                  >
                    LinkedIn
                  </a>
                )}
                {settings.instagram_url && (
                  <a
                    href={settings.instagram_url}
                    target='_blank'
                    rel='noreferrer'
                    className='text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 transition-colors'
                  >
                    Instagram
                  </a>
                )}
              </nav>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

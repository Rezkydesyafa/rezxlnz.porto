import { Sidebar } from '@/components/sidebar/Sidebar';
import { MobileNav } from '@/components/sidebar/MobileNav';
import ChatbotWidget, {
  type ChatbotContentSnapshot,
} from '@/components/chatbot/ChatbotWidget';
import ClientCursor from '@/components/ui/ClientCursor';
import CommandPalette from '@/components/ui/CommandPalette';
import PageTransition from '@/components/ui/PageTransition';
import WelcomeLoader from '@/components/ui/WelcomeLoader';
import { I18nProvider } from '@/components/I18nProvider';
import { getServerLocale } from '@/lib/i18n-server';
import {
  getFeaturedExperiences,
  getSiteSettings,
  getStackItems,
} from '@/lib/content/home';
import { getFeaturedProjects } from '@/lib/content/projects';
import { getFeaturedWritings } from '@/lib/content/writings';
import { getAchievements } from '@/lib/content/achievements';

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getServerLocale();
  const [
    settings,
    featuredProjects,
    featuredWritings,
    featuredExperiences,
    achievements,
    stack,
  ] = await Promise.all([
    getSiteSettings(),
    getFeaturedProjects(3, locale),
    getFeaturedWritings(2, locale),
    getFeaturedExperiences(),
    getAchievements(),
    getStackItems(),
  ]);
  const chatbotContent: ChatbotContentSnapshot = {
    projects: featuredProjects.map((project) => ({
      slug: project.slug,
      title: project.title,
      description: project.description,
      github_url: project.github_url,
      live_url: project.live_url,
    })),
    writings: featuredWritings.map((writing) => ({
      slug: writing.slug,
      title: writing.title,
      description: writing.description,
    })),
    experiences: featuredExperiences.map((experience) => ({
      company: experience.company,
      role: experience.role,
      date_label: experience.date_label,
      description: experience.description,
    })),
    achievements: achievements.slice(0, 3).map((achievement) => ({
      title: achievement.title,
      issuer: achievement.issuer,
      issued_at: achievement.issued_at,
      verify_url: achievement.verify_url,
    })),
    stack,
  };

  return (
    <I18nProvider initialLocale={locale}>
      <div className='flex min-h-screen overflow-x-hidden'>
        <WelcomeLoader label={locale === 'id' ? 'Selamat datang' : 'Welcome'} />
        <div data-print-hidden='true'>
          <ClientCursor />
          <CommandPalette />
          <ChatbotWidget
            key={locale}
            settings={settings}
            content={chatbotContent}
          />
        </div>
        <div data-print-hidden='true'>
          <MobileNav settings={settings} />
          <Sidebar settings={settings} />
        </div>
        <main className='flex-1 md:ml-[250px] px-6 py-8 mt-16 md:mt-0 md:p-12 lg:p-16 overflow-hidden print:m-0 print:p-0 print:overflow-visible'>
          <PageTransition>{children}</PageTransition>
        </main>
      </div>
    </I18nProvider>
  );
}

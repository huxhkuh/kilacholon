import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { infoPages } from '@/lib/site-info';
import { appUrl } from '@/lib/urls';
import { getCategory } from '@/data/content';
import { brandDescription, guideDescription, guideTitle, tagline } from '@/lib/brand';

const titles: Record<string, string> = {
  '/': tagline, '/categories': 'תחומי ידע', '/dictionary': 'מילון מושגים',
  '/community': 'קהילת הכותבים', '/search': 'חיפוש במיכלכלה', '/avatar': 'האווטאר שלי', '/writing-guide': guideTitle,
};

export default function RouteMetadata() {
  const { pathname, hash, search } = useLocation();
  useEffect(() => {
    const route = pathname.replace(/\/$/, '') || '/';
    if (route === '/community' && !hash) window.scrollTo({ top: 0, behavior: 'instant' });
    const url = appUrl(route);
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = url;
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', url);
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.append(robots); }
    const isWriter = route === '/community' && new URLSearchParams(search).has('writer');
    robots.content = isWriter || /^\/(auth|profile|avatar|edit|admin|search)(\/|$)/.test(pathname) ? 'noindex,follow' : 'index,follow';
    if (!route.startsWith('/entry/')) {
      document.querySelector('meta[property="og:image"]')?.setAttribute('content', appUrl("share.jpg"));
      document.querySelector('meta[property="og:type"]')?.setAttribute('content', 'website');
      const info = infoPages.find(page => page.path === route);
      const category = route.startsWith('/category/') ? getCategory(route.slice(10)) : undefined;
      const filters = new URLSearchParams(search);
      const title = isWriter ? 'כרטיס כותב' : route === '/search' && filters.get('saved') === '1' ? 'השמורים שלי'
        : route === '/search' && filters.get('type') === 'topics' ? 'נושאים שממתינים לכתיבה'
        : route === '/search' && filters.get('type') === 'calculator' ? 'ערכים עם מחשבון'
        : route === '/dictionary' && filters.get('view') === 'gallery' ? 'המילון המאויר'
        : category?.name ?? info?.title ?? titles[route];
      if (title) document.title = `${title} — מיכלכלה`;
      const description = category?.description ?? info?.description ?? (route === '/writing-guide' ? guideDescription : brandDescription);
      document.querySelector('meta[name="description"]')?.setAttribute('content', description);
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', `${title ?? tagline} — מיכלכלה`);
    }
  }, [pathname, search, hash]);
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

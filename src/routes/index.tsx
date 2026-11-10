import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route = createFileRoute('/')({
  beforeLoad: () => { throw redirect({ to: '/dashboard' }); },
  head: () => ({ meta: [{ title: 'JobTrack – Personal Job Search' }, { name: 'description', content: 'Your private job application tracker.' }, { property: 'og:title', content: 'JobTrack – Personal Job Search' }, { property: 'og:description', content: 'Your private job application tracker.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
});

import { createFileRoute, redirect } from '@tanstack/react-router';
export const Route = createFileRoute('/demo/')({
  beforeLoad: () => { throw redirect({ to: '/demo/dashboard' }); },
  head: () => ({ meta: [
    { title: 'Explore Demo – JobTrack' },
    { name: 'description', content: 'Explore JobTrack with isolated sample job applications, no account required.' },
    { property: 'og:title', content: 'Explore Demo – JobTrack' },
    { property: 'og:description', content: 'Explore JobTrack with isolated sample job applications, no account required.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
});

import { getRouteApi } from '@tanstack/react-router';

import { HomeCta } from './home-cta';
import { HomeFeatures } from './home-features';
import { HomeHeader } from './home-header';
import { HomeHero } from './home-hero';
import { HomeSteps } from './home-steps';

const route = getRouteApi('/');

export function HomePage() {
  const userName = route.useRouteContext({
    select: ({ auth }) => (auth.user ? auth.user.firstName || auth.user.email : null),
  });

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <HomeHeader />
      <main className="flex-1">
        <HomeHero userName={userName} />
        <HomeFeatures />
        <HomeSteps />
        <HomeCta isSignedIn={userName !== null} />
      </main>
      <footer className="text-muted-foreground border-t">
        <div className="flex items-center justify-between px-4 py-6 text-xs md:px-10">
          <span>Sổ cái · Quản lý quỹ theo kỳ</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}

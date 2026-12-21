/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicDataProvider, usePublicData } from './contexts/PublicDataContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileBottomBar } from './components/MobileBottomBar';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { EnrolPage } from './pages/EnrolPage';
import { SummerCampPage } from './pages/SummerCampPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';

interface RouteState {
  pathname: string;
  search: string;
}

function getCurrentRoute(): RouteState {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

function AppRouter() {
  const { courses, loading } = usePublicData();
  const [route, setRoute] = useState<RouteState>(getCurrentRoute);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(getCurrentRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string, hash?: string) => {
    const url = hash ? `${path}#${hash}` : path;
    if (window.location.pathname + window.location.search + window.location.hash !== url) {
      window.history.pushState({}, '', url);
    }
    const [nextPathname, nextSearchPart] = path.split('?');
    setRoute({
      pathname: nextPathname || '/',
      search: nextSearchPart ? `?${nextSearchPart}` : '',
    });

    if (hash) {
      window.requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleEnrol = useCallback(
    (courseSlug?: string, childClass?: string) => {
      const params = new URLSearchParams();
      if (courseSlug) params.set('course', courseSlug);
      if (childClass) params.set('class', childClass);
      const qs = params.toString();
      navigate(qs ? `/enroll?${qs}` : '/enroll');
    },
    [navigate]
  );

  // Admin dashboard route uses its own dedicated layout and auth gate
  if (route.pathname === '/admin' || route.pathname === '/admin/') {
    return <AdminPage onNavigate={navigate} />;
  }

  const courseSlugMatch = route.pathname.startsWith('/courses/')
    ? route.pathname.replace('/courses/', '').replace(/\/$/, '')
    : null;
  const activeCourse = courseSlugMatch
    ? courses.find((c) => c.slug === courseSlugMatch) || null
    : null;

  const searchParams = new URLSearchParams(route.search);
  const preselectedCourseSlug = searchParams.get('course') || undefined;
  const preselectedClass = searchParams.get('class') || undefined;

  let pageContent: React.ReactNode;
  if (route.pathname === '/courses') {
    pageContent = <CoursesPage onNavigate={navigate} onEnrol={handleEnrol} />;
  } else if (courseSlugMatch) {
    if (loading) {
      pageContent = (
        <div className="min-h-[60vh] flex items-center justify-center p-8 text-ink-muted">
          Loading course details...
        </div>
      );
    } else if (activeCourse) {
      pageContent = (
        <CourseDetailPage
          course={activeCourse}
          onNavigate={navigate}
          onEnrol={handleEnrol}
        />
      );
    } else {
      pageContent = (
        <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 bg-background">
          <div className="max-w-md w-full rounded-2xl bg-surface border border-rule p-8 text-center shadow-soft">
            <h1 className="text-2xl font-bold text-ink">Course not found</h1>
            <p className="mt-2 text-base text-ink-muted">
              This course may be hidden or no longer available.
            </p>
            <button
              type="button"
              onClick={() => navigate('/courses')}
              className="mt-6 btn-primary"
            >
              Browse visible courses
            </button>
          </div>
        </div>
      );
    }
  } else if (route.pathname === '/enroll' || route.pathname === '/enrol') {
    pageContent = (
      <EnrolPage
        preselectedCourseSlug={preselectedCourseSlug}
        preselectedClass={preselectedClass}
        onNavigate={navigate}
      />
    );
  } else if (route.pathname === '/summer-camp') {
    pageContent = <SummerCampPage onNavigate={navigate} onEnrol={handleEnrol} />;
  } else if (route.pathname === '/contact') {
    pageContent = <ContactPage />;
  } else {
    pageContent = <HomePage onNavigate={navigate} onEnrol={handleEnrol} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Header currentPath={route.pathname} onNavigate={navigate} />
      <main id="main-content" className="flex-1">
        {pageContent}
      </main>
      <Footer onNavigate={navigate} />
      <FloatingWhatsAppButton currentPath={route.pathname} activeCourse={activeCourse} />
      <MobileBottomBar currentPath={route.pathname} onEnrol={handleEnrol} activeCourse={activeCourse} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PublicDataProvider>
        <AppRouter />
      </PublicDataProvider>
    </ErrorBoundary>
  );
}

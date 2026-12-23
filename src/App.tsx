/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicDataProvider, usePublicData } from './contexts/PublicDataContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { MobileBottomBar } from './components/MobileBottomBar';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { HomePage } from './pages/HomePage';
import { isSchoolPartnershipCourse } from './utils/courseMeta';

const CoursesPage = lazy(() =>
  import('./pages/CoursesPage').then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import('./pages/CourseDetailPage').then((m) => ({ default: m.CourseDetailPage }))
);
const EnrolPage = lazy(() =>
  import('./pages/EnrolPage').then((m) => ({ default: m.EnrolPage }))
);
const SchoolRegistrationPage = lazy(() =>
  import('./pages/SchoolRegistrationPage').then((m) => ({ default: m.SchoolRegistrationPage }))
);
const SchoolLoginPage = lazy(() =>
  import('./pages/SchoolLoginPage').then((m) => ({ default: m.SchoolLoginPage }))
);
const SummerCampPage = lazy(() =>
  import('./pages/SummerCampPage').then((m) => ({ default: m.SummerCampPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);

function PageLoadingFallback({ label = 'Loading page...' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-8 text-ink-muted">
      {label}
    </div>
  );
}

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
    let targetPath = path;
    const [rawPathname] = path.split('?');
    if (rawPathname.startsWith('/courses/')) {
      const targetSlug = rawPathname.replace('/courses/', '').replace(/\/$/, '');
      const targetCourse = courses.find((c) => c.slug === targetSlug);
      if (
        isSchoolPartnershipCourse(targetCourse) ||
        isSchoolPartnershipCourse({ slug: targetSlug })
      ) {
        targetPath = '/school-registration';
      }
    }

    const url = hash && targetPath === path ? `${targetPath}#${hash}` : targetPath;
    if (window.location.pathname + window.location.search + window.location.hash !== url) {
      window.history.pushState({}, '', url);
    }
    const [nextPathname, nextSearchPart] = targetPath.split('?');
    setRoute({
      pathname: nextPathname || '/',
      search: nextSearchPart ? `?${nextSearchPart}` : '',
    });

    if (hash && targetPath === path) {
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
  }, [courses]);

  const handleEnrol = useCallback(
    (courseSlug?: string, childClass?: string, type?: 'free-trial', kitName?: string) => {
      if (courseSlug) {
        const targetCourse = courses.find((c) => c.slug === courseSlug);
        if (
          isSchoolPartnershipCourse(targetCourse) ||
          isSchoolPartnershipCourse({ slug: courseSlug })
        ) {
          navigate('/school-registration');
          return;
        }
      }
      const params = new URLSearchParams();
      if (type === 'free-trial') params.set('type', 'free-trial');
      if (courseSlug) params.set('course', courseSlug);
      if (childClass) params.set('class', childClass);
      if (kitName) params.set('kit', kitName);
      const qs = params.toString();
      navigate(qs ? `/enroll?${qs}` : '/enroll');
    },
    [courses, navigate]
  );

  const courseSlugMatch = route.pathname.startsWith('/courses/')
    ? route.pathname.replace('/courses/', '').replace(/\/$/, '')
    : null;
  const activeCourse = courseSlugMatch
    ? courses.find((c) => c.slug === courseSlugMatch) || null
    : null;

  const searchParams = new URLSearchParams(route.search);
  const preselectedCourseSlug = searchParams.get('course') || undefined;
  const preselectedClass = searchParams.get('class') || undefined;
  const preselectedKitName = searchParams.get('kit') || undefined;
  const enquiryTypeParam =
    searchParams.get('type') === 'free-trial' ? 'Free trial' : 'General';

  const handleBookTrial = useCallback(
    (courseSlug?: string) => {
      handleEnrol(courseSlug || activeCourse?.slug || undefined, undefined, 'free-trial');
    },
    [handleEnrol, activeCourse?.slug]
  );

  const handleEnquireKit = useCallback(
    (kitName: string) => {
      handleEnrol('robotics-kit', undefined, undefined, kitName);
    },
    [handleEnrol]
  );

  useEffect(() => {
    if (activeCourse && isSchoolPartnershipCourse(activeCourse)) {
      window.history.replaceState({}, '', '/school-registration');
      setRoute({ pathname: '/school-registration', search: '' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    } else if (
      (route.pathname === '/enroll' || route.pathname === '/enrol') &&
      preselectedCourseSlug
    ) {
      const targetCourse = courses.find((c) => c.slug === preselectedCourseSlug);
      if (
        isSchoolPartnershipCourse(targetCourse) ||
        isSchoolPartnershipCourse({ slug: preselectedCourseSlug })
      ) {
        window.history.replaceState({}, '', '/school-registration');
        setRoute({ pathname: '/school-registration', search: '' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, [activeCourse, courses, preselectedCourseSlug, route.pathname]);

  // Admin dashboard route uses its own dedicated layout and auth gate
  if (route.pathname === '/admin' || route.pathname === '/admin/') {
    return (
      <Suspense fallback={<PageLoadingFallback label="Loading admin dashboard..." />}>
        <AdminPage onNavigate={navigate} />
      </Suspense>
    );
  }

  // School portal login & read-only dashboard uses its own dedicated layout separate from admin
  if (route.pathname === '/school-login' || route.pathname === '/school-login/') {
    return (
      <Suspense fallback={<PageLoadingFallback label="Loading school portal..." />}>
        <SchoolLoginPage onNavigate={navigate} />
      </Suspense>
    );
  }

  let pageContent: React.ReactNode;
  if (route.pathname === '/school-registration' || route.pathname === '/school-registration/') {
    pageContent = <SchoolRegistrationPage onNavigate={navigate} />;
  } else if (route.pathname === '/courses') {
    pageContent = <CoursesPage onNavigate={navigate} onEnrol={handleEnrol} />;
  } else if (courseSlugMatch) {
    if (loading) {
      pageContent = (
        <div className="min-h-[60vh] flex items-center justify-center p-8 text-ink-muted">
          Loading course details...
        </div>
      );
    } else if (activeCourse && isSchoolPartnershipCourse(activeCourse)) {
      pageContent = <SchoolRegistrationPage onNavigate={navigate} />;
    } else if (activeCourse) {
      pageContent = (
        <CourseDetailPage
          course={activeCourse}
          onNavigate={navigate}
          onEnrol={handleEnrol}
          onBookTrial={handleBookTrial}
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
        preselectedKitName={preselectedKitName}
        enquiryType={enquiryTypeParam}
        onNavigate={navigate}
      />
    );
  } else if (route.pathname === '/summer-camp') {
    pageContent = <SummerCampPage onNavigate={navigate} onEnrol={handleEnrol} />;
  } else if (route.pathname === '/contact') {
    pageContent = <ContactPage />;
  } else {
    pageContent = (
      <HomePage
        onNavigate={navigate}
        onEnrol={handleEnrol}
        onBookTrial={handleBookTrial}
        onEnquireKit={handleEnquireKit}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Header currentPath={route.pathname} onNavigate={navigate} onBookTrial={() => handleBookTrial()} />
      <main id="main-content" className="flex-1">
        <Suspense fallback={<PageLoadingFallback />}>
          {pageContent}
        </Suspense>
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

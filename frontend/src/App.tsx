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
import { DemoSessionModal, type DemoSessionRequest } from './components/DemoSessionModal';
import { HomePage } from './pages/HomePage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { EnrolPage } from './pages/EnrolPage';
import { SchoolRegistrationPage } from './pages/SchoolRegistrationPage';
import { SchoolLoginPage } from './pages/SchoolLoginPage';
import { TrainerRegistrationPage } from './pages/TrainerRegistrationPage';
import { SummerCampPage } from './pages/SummerCampPage';
import { ContactPage } from './pages/ContactPage';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { VideosPage } from './pages/VideosPage';
import { TestimonialsPage } from './pages/TestimonialsPage';
import { FaqPage } from './pages/FaqPage';
import { AdminPage } from './pages/AdminPage';
import { isLegacyCourse, isSchoolPartnershipCourse } from './utils/courseMeta';
import type { CourseItem } from './types';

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
  const [demoRequest, setDemoRequest] = useState<DemoSessionRequest | null>(null);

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
    (courseSlug?: string, childClass?: string, type?: 'demo' | 'free-trial', kitName?: string) => {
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
      if (type === 'demo' || type === 'free-trial') params.set('type', 'demo');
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
  const typeParam = searchParams.get('type');
  const enquiryTypeParam =
    typeParam === 'demo' || typeParam === 'free-trial' ? 'Demo' : 'General';

  const handleBookDemo = useCallback(
    (courseSlug?: string) => {
      handleEnrol(courseSlug || activeCourse?.slug || undefined, undefined, 'demo');
    },
    [handleEnrol, activeCourse?.slug]
  );

  const handleBookFreeTrial = useCallback(() => {
    const clean = route.pathname === '/' ? '/' : route.pathname.replace(/\/+$/, '');
    const el = document.getElementById('free-trial');
    if (clean === '/' && el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/', 'free-trial');
    }
  }, [navigate, route.pathname]);

  const handleOpenDemoModal = useCallback((course: CourseItem, defaultGrade?: string) => {
    setDemoRequest({ course, defaultGrade });
  }, []);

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
    } else if (
      courseSlugMatch &&
      (isLegacyCourse({ slug: courseSlugMatch }) || (!loading && !activeCourse))
    ) {
      window.history.replaceState({}, '', '/courses');
      setRoute({ pathname: '/courses', search: '' });
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeCourse, courseSlugMatch, courses, loading, preselectedCourseSlug, route.pathname]);

  // Admin dashboard route uses its own dedicated layout and auth gate
  if (route.pathname === '/admin' || route.pathname === '/admin/') {
    return <AdminPage onNavigate={navigate} />;
  }

  // School portal login & read-only dashboard uses its own dedicated layout separate from admin
  if (route.pathname === '/school-login' || route.pathname === '/school-login/') {
    return <SchoolLoginPage onNavigate={navigate} />;
  }

  const cleanPath =
    route.pathname === '/' ? '/' : route.pathname.replace(/\/+$/, '');

  let pageContent: React.ReactNode;
  if (cleanPath === '/school-registration') {
    pageContent = <SchoolRegistrationPage onNavigate={navigate} />;
  } else if (cleanPath === '/trainer-registration') {
    pageContent = <TrainerRegistrationPage onNavigate={navigate} />;
  } else if (cleanPath === '/about') {
    pageContent = <AboutPage onNavigate={navigate} onBookTrial={() => handleBookDemo()} />;
  } else if (cleanPath === '/gallery') {
    pageContent = <GalleryPage onNavigate={navigate} onEnquireKit={handleEnquireKit} />;
  } else if (cleanPath === '/videos') {
    pageContent = <VideosPage />;
  } else if (cleanPath === '/testimonials') {
    pageContent = <TestimonialsPage onNavigate={navigate} onBookTrial={() => handleBookDemo()} />;
  } else if (cleanPath === '/faq') {
    pageContent = <FaqPage onNavigate={navigate} onBookTrial={() => handleBookDemo()} />;
  } else if (cleanPath === '/courses') {
    pageContent = (
      <CoursesPage
        onNavigate={navigate}
        onEnrol={handleEnrol}
        onBookDemo={handleOpenDemoModal}
      />
    );
  } else if (courseSlugMatch) {
    if (activeCourse && isSchoolPartnershipCourse(activeCourse)) {
      pageContent = <SchoolRegistrationPage onNavigate={navigate} />;
    } else if (activeCourse) {
      pageContent = (
        <CourseDetailPage
          course={activeCourse}
          selectedClass={preselectedClass}
          onNavigate={navigate}
          onEnrol={handleEnrol}
          onBookDemo={handleOpenDemoModal}
        />
      );
    } else if (loading) {
      pageContent = (
        <div className="bg-background min-h-[70vh] py-12 sm:py-16">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 animate-pulse space-y-6">
            <div className="h-5 w-32 rounded bg-tint" />
            <div className="h-10 w-2/3 max-w-lg rounded bg-tint" />
            <div className="h-5 w-full max-w-2xl rounded bg-tint" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">
              <div className="lg:col-span-7 aspect-[16/10] rounded-2xl bg-tint" />
              <div className="lg:col-span-5 h-64 rounded-2xl bg-tint" />
            </div>
          </div>
        </div>
      );
    } else {
      pageContent = (
        <CoursesPage
          onNavigate={navigate}
          onEnrol={handleEnrol}
          onBookDemo={handleOpenDemoModal}
        />
      );
    }
  } else if (cleanPath === '/enroll' || cleanPath === '/enrol') {
    pageContent = (
      <EnrolPage
        preselectedCourseSlug={preselectedCourseSlug}
        preselectedClass={preselectedClass}
        preselectedKitName={preselectedKitName}
        enquiryType={enquiryTypeParam}
        onNavigate={navigate}
      />
    );
  } else if (cleanPath === '/summer-camp') {
    pageContent = <SummerCampPage onNavigate={navigate} onEnrol={handleEnrol} />;
  } else if (cleanPath === '/contact') {
    pageContent = <ContactPage />;
  } else {
    pageContent = (
      <HomePage
        onNavigate={navigate}
        onEnrol={handleEnrol}
        onBookTrial={handleBookDemo}
        onBookDemo={handleOpenDemoModal}
        onEnquireKit={handleEnquireKit}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-ink">
      <Header currentPath={route.pathname} onNavigate={navigate} onBookTrial={handleBookFreeTrial} />
      <main id="main-content" className="flex-1">
        {pageContent}
      </main>
      <Footer onNavigate={navigate} />
      <FloatingWhatsAppButton currentPath={route.pathname} activeCourse={activeCourse} />
      <MobileBottomBar currentPath={route.pathname} onEnrol={handleEnrol} activeCourse={activeCourse} />
      <DemoSessionModal request={demoRequest} onClose={() => setDemoRequest(null)} />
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

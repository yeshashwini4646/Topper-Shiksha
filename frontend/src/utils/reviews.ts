import type { ReviewItem } from '../types';

export const FEATURED_STUDENT_REVIEW: ReviewItem = {
  id: 'featured-presidency-painting-cca',
  quote:
    "Topper Shiksha's Painting CCA was my favorite class! I learned different painting techniques, explored new colors, and created my own artworks. It helped me express my creativity in a fun way!",
  author: 'Student from Presidency School',
  role: 'Student',
  course: 'Painting CCA',
  city: 'Bangalore',
  type: 'student',
  image: '/images/student%20feedback%204.png',
  imageAlt: 'Student from Presidency School holding Topper Shiksha completion certificate',
  rating: 5,
};

export function isPlaceholderReview(item: ReviewItem): boolean {
  const quote = (item.quote || '').toLowerCase();
  const author = (item.author || '').toLowerCase();
  return quote.includes('[placeholder') || author.includes('(placeholder)');
}

export function buildReviewSlides(testimonials: ReviewItem[]): ReviewItem[] {
  const realAdminReviews = testimonials.filter((item) => !isPlaceholderReview(item));
  const adminPhoto4Idx = realAdminReviews.findIndex((item) => {
    const img = (item.image || '').toLowerCase();
    return (
      img.includes('student%20feedback%204.png') ||
      img.includes('student feedback 4.png') ||
      item.quote.toLowerCase().includes('painting cca')
    );
  });

  if (adminPhoto4Idx >= 0) {
    const first = realAdminReviews[adminPhoto4Idx];
    const rest = realAdminReviews.filter((_, idx) => idx !== adminPhoto4Idx);
    return [first, ...rest];
  }

  return [FEATURED_STUDENT_REVIEW, ...realAdminReviews];
}

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Star } from 'lucide-react';
import { GOOGLE_BUSINESS_PROFILE_URL, googleReviewsData } from '../data/googleReviewsData';
import './GoogleReviewsSection.css';

const AUTO_SCROLL_PX_PER_SEC = 36;
const STEP_ANIMATION_MS = 380;
const READ_MORE_THRESHOLD = 165;

function GoogleMark({ className = 'w-5 h-5' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function GoogleWordmark() {
  return (
    <span className="font-sans font-semibold tracking-tight text-[13px]" aria-label="Google">
      <span style={{ color: '#4285F4' }}>G</span>
      <span style={{ color: '#EA4335' }}>o</span>
      <span style={{ color: '#FBBC05' }}>o</span>
      <span style={{ color: '#4285F4' }}>g</span>
      <span style={{ color: '#34A853' }}>l</span>
      <span style={{ color: '#EA4335' }}>e</span>
    </span>
  );
}

function StarRow({ rating, max = 5, size = 15 }) {
  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`${rating} out of ${max} stars`}
      role="img"
    >
      {Array.from({ length: max }).map((_, index) => {
        const filled = index < rating;
        return (
          <Star
            key={index}
            size={size}
            className={
              filled
                ? 'fill-[#FBBC05] text-[#FBBC05]'
                : 'fill-white/25 text-white/25'
            }
            aria-hidden="true"
          />
        );
      })}
    </div>
  );
}

function ReviewCard({ review, isExpanded, onToggleExpand, isClone = false }) {
  const isLong = review.text.length > READ_MORE_THRESHOLD;

  return (
    <article
      className="google-review-card"
      aria-hidden={isClone ? 'true' : undefined}
    >
      <div>
        {/* Card Header: Colored Initial Avatar + Name + Google Icon */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-full text-white font-semibold text-[15px] flex items-center justify-center shrink-0 uppercase select-none"
              style={{ backgroundColor: review.avatarBg }}
              aria-hidden="true"
            >
              {review.initials}
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold text-white leading-snug truncate">
                {review.reviewerName}
              </h3>
              <span className="text-[12px] text-white/55 block">
                Google Review
              </span>
            </div>
          </div>

          <GoogleMark className="w-5 h-5 shrink-0 mt-0.5" />
        </div>

        {/* Individual Star Rating */}
        <div className="mb-3">
          <StarRow rating={review.rating} size={15} />
        </div>

        {/* Review Content */}
        <p
          className={`text-[13.5px] sm:text-[14px] text-white/80 leading-[1.6] whitespace-pre-line ${
            !isExpanded && isLong ? 'google-review-text-clamped' : ''
          }`}
        >
          {review.text}
        </p>
      </div>

      {/* Bottom Divider + Read More / Read Less */}
      {isLong && (
        <div className="pt-3.5 mt-4 border-t border-white/10">
          <button
            type="button"
            tabIndex={isClone ? -1 : 0}
            aria-expanded={!isClone ? isExpanded : undefined}
            onClick={isClone ? undefined : () => onToggleExpand(review.id)}
            className="text-[13px] font-medium text-[#F5B400] hover:text-[#FFD54F] transition-colors cursor-pointer"
          >
            {isExpanded ? 'Read less' : 'Read more'}
          </button>
        </div>
      )}
    </article>
  );
}

export function GoogleReviewsSection() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [expandedIds, setExpandedIds] = useState({});

  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const primaryGroupRef = useRef(null);

  const offsetRef = useRef(0);
  const groupWidthRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isFocusWithinRef = useRef(false);
  const isTouchingRef = useRef(false);
  const hasExpandedCardRef = useRef(false);
  const stepAnimRef = useRef(null);

  const touchStartRef = useRef({
    x: 0,
    y: 0,
    startOffset: 0,
    axisLocked: null,
  });

  useEffect(() => {
    hasExpandedCardRef.current = Object.values(expandedIds).some(Boolean);
  }, [expandedIds]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setPrefersReducedMotion(event.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const wrapOffset = useCallback((value) => {
    const width = groupWidthRef.current;
    if (!width || width <= 0) return 0;
    let next = value % width;
    if (next < 0) next += width;
    return next;
  }, []);

  const applyTransform = useCallback(() => {
    if (!trackRef.current || prefersReducedMotion) return;
    trackRef.current.style.transform = `translate3d(${-offsetRef.current}px, 0, 0)`;
  }, [prefersReducedMotion]);

  // Measure the primary set width for seamless modulo wrapping
  useEffect(() => {
    const groupEl = primaryGroupRef.current;
    if (!groupEl) return undefined;

    const updateWidth = () => {
      groupWidthRef.current = groupEl.offsetWidth;
      offsetRef.current = wrapOffset(offsetRef.current);
      applyTransform();
    };

    updateWidth();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(updateWidth);
    observer.observe(groupEl);
    return () => observer.disconnect();
  }, [wrapOffset, applyTransform]);

  // Continuous right-to-left animation loop
  useEffect(() => {
    if (prefersReducedMotion) {
      if (trackRef.current) trackRef.current.style.transform = '';
      return undefined;
    }

    let rafId = 0;
    let lastTimestamp = 0;

    const tick = (timestamp) => {
      if (!lastTimestamp) lastTimestamp = timestamp;
      const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
      lastTimestamp = timestamp;

      const anim = stepAnimRef.current;
      if (anim) {
        const progress = Math.min((timestamp - anim.startTime) / STEP_ANIMATION_MS, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        offsetRef.current = wrapOffset(anim.startOffset + anim.delta * eased);
        applyTransform();
        if (progress >= 1) {
          stepAnimRef.current = null;
        }
      } else {
        const paused =
          isHoveredRef.current ||
          isFocusWithinRef.current ||
          isTouchingRef.current ||
          hasExpandedCardRef.current;

        if (!paused && groupWidthRef.current > 0) {
          offsetRef.current = wrapOffset(
            offsetRef.current + AUTO_SCROLL_PX_PER_SEC * dt
          );
          applyTransform();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [prefersReducedMotion, wrapOffset, applyTransform]);

  const handleStep = useCallback(
    (direction) => {
      const groupEl = primaryGroupRef.current;
      const cardEl = groupEl?.querySelector('.google-review-card');
      const gapPx = groupEl
        ? parseFloat(window.getComputedStyle(groupEl).columnGap || '20') || 20
        : 20;
      const cardStep = cardEl ? cardEl.offsetWidth + gapPx : 338;

      if (prefersReducedMotion && viewportRef.current) {
        viewportRef.current.scrollBy({
          left: direction * cardStep,
          behavior: 'auto',
        });
        return;
      }

      stepAnimRef.current = {
        startOffset: offsetRef.current,
        delta: direction * cardStep,
        startTime: performance.now(),
      };
    },
    [prefersReducedMotion]
  );

  const handleToggleExpand = useCallback((id) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleTouchStart = (e) => {
    if (prefersReducedMotion || e.touches.length !== 1) return;
    stepAnimRef.current = null;
    isTouchingRef.current = true;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      startOffset: offsetRef.current,
      axisLocked: null,
    };
  };

  const handleTouchMove = (e) => {
    if (prefersReducedMotion || !isTouchingRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;

    if (!touchStartRef.current.axisLocked) {
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
        touchStartRef.current.axisLocked =
          Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      }
    }

    if (touchStartRef.current.axisLocked === 'x') {
      offsetRef.current = wrapOffset(touchStartRef.current.startOffset - dx);
      applyTransform();
    }
  };

  const handleTouchEnd = () => {
    isTouchingRef.current = false;
    touchStartRef.current.axisLocked = null;
  };

  return (
    <section
      id="patient-reviews"
      data-nav-theme="dark"
      aria-labelledby="google-reviews-heading"
      className="google-reviews-section w-full text-white py-16 sm:py-20 lg:py-28 px-6 lg:px-16 overflow-x-clip border-t border-white/10"
    >
      <div className="max-w-[1600px] w-full mx-auto">
        {/* Section Heading */}
        <div className="max-w-2xl mb-10 sm:mb-12">
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#00A99D] mb-3 block">
            PATIENT EXPERIENCES
          </span>
          <h2
            id="google-reviews-heading"
            className="text-[30px] sm:text-[42px] lg:text-[50px] font-medium leading-[1.08] tracking-[-0.02em] text-white mb-3"
          >
            What Our Patients Say on{' '}
            <span className="text-[#00A99D]">Google</span>
          </h2>
          <p className="text-[14.5px] sm:text-[15.5px] text-white/70 leading-relaxed">
            Real feedback shared by patients and families about their experiences at Sabari Hospitals.
          </p>
        </div>

        {/* Reference Two-Column Layout: Left Summary + Vertical Divider + Right Carousel */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-10 lg:gap-0">
          {/* LEFT SIDE: Logo, Heading, Stars, Powered by Google, Action Buttons */}
          <aside className="w-full lg:w-[320px] xl:w-[340px] shrink-0 lg:pr-10 lg:border-r lg:border-white/10 flex flex-col">
            {/* Logo + Brand Name */}
            <div className="flex items-center gap-3.5 pb-5 border-b border-white/10">
              <div className="w-14 h-14 rounded-full bg-white p-1.5 flex items-center justify-center shrink-0 shadow-sm">
                <img
                  src="/logo.png"
                  alt="Sabari Hospitals"
                  className="w-full h-full object-contain"
                />
              </div>
              <h3 className="text-[18px] sm:text-[20px] font-semibold tracking-[0.04em] uppercase text-white leading-tight">
                SABARI HOSPITALS
              </h3>
            </div>

            {/* Stars & Google Attribution */}
            <div className="pt-5 pb-6">
              <StarRow rating={5} size={19} />
              <p className="text-[14px] font-medium text-white/90 mt-2.5">
                Based on Google Reviews
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[12px] text-white/55">Powered by</span>
                <GoogleWordmark />
              </div>
            </div>

            {/* External Google Buttons */}
            <div className="flex flex-col gap-3">
              <a
                href={GOOGLE_BUSINESS_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 w-full bg-[#1A73E8] hover:bg-[#00A99D] text-white text-[13.5px] font-semibold px-5 py-3 rounded-lg transition-colors duration-200 shadow-sm"
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                  <GoogleMark className="w-3.5 h-3.5" />
                </span>
                <span>Review Us on Google</span>
              </a>

              <a
                href={GOOGLE_BUSINESS_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full bg-white/[0.04] hover:bg-white/[0.09] text-white border border-white/15 hover:border-[#00A99D] text-[13.5px] font-medium px-5 py-3 rounded-lg transition-colors duration-200"
              >
                <span>View Our Business Profile</span>
                <ExternalLink size={14} className="opacity-80" aria-hidden="true" />
              </a>
            </div>
          </aside>

          {/* RIGHT SIDE: Subtle < > Arrows + Continuous Review Cards */}
          <div className="flex-1 min-w-0 lg:pl-10 flex flex-col">
            {/* Top-Right Prev / Next Navigation Circles */}
            <div className="flex items-center justify-end gap-2 mb-4">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous patient review"
                className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/15 text-white/75 hover:text-white hover:border-[#00A99D] hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next patient review"
                className="w-9 h-9 rounded-full bg-white/[0.04] border border-white/15 text-white/75 hover:text-white hover:border-[#00A99D] hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Infinite Marquee Viewport */}
            <div
              ref={viewportRef}
              role="region"
              aria-roledescription="carousel"
              aria-label="Patient reviews from Google"
              className={`google-reviews-viewport ${
                prefersReducedMotion
                  ? 'google-reviews-viewport--reduced'
                  : 'google-reviews-viewport--marquee'
              }`}
              onMouseEnter={() => {
                isHoveredRef.current = true;
              }}
              onMouseLeave={() => {
                isHoveredRef.current = false;
              }}
              onFocusCapture={() => {
                isFocusWithinRef.current = true;
              }}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) {
                  isFocusWithinRef.current = false;
                }
              }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
            >
              <div ref={trackRef} className="google-reviews-track">
                {/* Primary accessible review set */}
                <div ref={primaryGroupRef} className="google-reviews-group">
                  {googleReviewsData.map((review) => (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      isExpanded={Boolean(expandedIds[review.id])}
                      onToggleExpand={handleToggleExpand}
                    />
                  ))}
                </div>

                {/* Visual-only duplicate set for seamless infinite looping */}
                {!prefersReducedMotion && (
                  <div className="google-reviews-group" aria-hidden="true">
                    {googleReviewsData.map((review) => (
                      <ReviewCard
                        key={`${review.id}-clone`}
                        review={review}
                        isExpanded={Boolean(expandedIds[review.id])}
                        onToggleExpand={handleToggleExpand}
                        isClone={true}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

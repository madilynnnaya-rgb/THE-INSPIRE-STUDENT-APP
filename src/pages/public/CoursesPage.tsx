import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { COURSES, type CourseId, type MsOfficeSubmodule } from '../../domain/academy';
import { useLanguage } from '../../contexts/LanguageContext';

type CategoryFilter = 'all' | 'office' | 'media' | 'dev';

const COURSE_CATEGORIES: Record<CourseId, CategoryFilter> = {
  'computer-basics': 'office',
  'ms-office': 'office',
  'bilingual-typing': 'office',
  'graphic-design': 'media',
  'video-editing': 'media',
  youtube: 'media',
  facebook: 'media',
  'web-development': 'dev',
  'ai-website-dev': 'dev',
  'android-app-dev': 'dev',
};

export const CoursesPage: React.FC = () => {
  const { t, isUrdu } = useLanguage();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [selectedId, setSelectedId] = useState<CourseId>('ms-office');
  const [msModule, setMsModule] = useState<MsOfficeSubmodule>('Excel');

  const visibleCourses = COURSES.filter((c) => filter === 'all' || COURSE_CATEGORIES[c.id] === filter);
  const selectedCourse = COURSES.find((c) => c.id === selectedId) ?? COURSES[0];

  return (
    <div className="py-gutter-xl lg:py-section">
      <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-xl">
        {/* Page Header & Filter Bar */}
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('Courses & Programs')}
            </h1>
            <p className="font-body text-body-md lg:text-body-lg text-muted">
              {t('10 main Category A course tracks. Fees and intake schedules are configured by academy admins.')}
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Course categories"
            className="inline-flex flex-wrap items-center gap-gutter-xs bg-surface p-1 rounded-DEFAULT border border-border"
          >
            {[
              { id: 'all' as const, label: 'All 10 Tracks' },
              { id: 'office' as const, label: 'Office & Typing' },
              { id: 'media' as const, label: 'Design & Social' },
              { id: 'dev' as const, label: 'Web, App & AI' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-sm font-body text-label-sm ${
                  filter === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-subtle'
                }`}
              >
                {t(tab.label)}
              </button>
            ))}
          </div>
        </div>

        {/* Course Cards Grid + Detail Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {visibleCourses.map((course) => {
              const isSelected = course.id === selectedCourse.id;
              return (
                <article
                  key={course.id}
                  className={`bg-surface border ${
                    isSelected ? 'border-primary ring-1 ring-primary' : 'border-border'
                  } rounded-lg p-gutter-lg flex flex-col justify-between gap-gutter-md`}
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-label-sm ${
                          course.id === 'bilingual-typing'
                            ? 'bg-warm-gold-soft text-on-warm-gold-soft'
                            : 'bg-primary-soft text-on-primary-soft'
                        }`}
                      >
                        {course.submodules
                          ? t(`Track ${course.number} · 3 Modules`)
                          : course.id === 'bilingual-typing'
                          ? t(`Track ${course.number} · Category A`)
                          : t(`Track ${course.number}`)}
                      </span>
                      <span className="material-symbols-outlined text-primary" aria-hidden="true">
                        {course.icon}
                      </span>
                    </div>
                    <h2 className="font-headline text-headline-sm text-navy">{t(course.title)}</h2>
                    <p className="font-body text-body-md text-muted">{t(course.shortDesc)}</p>
                    {course.submodules && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {course.submodules.map((mod) => (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => {
                              setSelectedId('ms-office');
                              setMsModule(mod);
                            }}
                            className={`px-2.5 py-0.5 rounded-full text-label-sm border ${
                              isSelected && msModule === mod
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-surface-subtle border-border text-navy'
                            }`}
                          >
                            {t(mod)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(course.id)}
                    className="text-left font-body text-label-lg text-primary hover:text-navy"
                  >
                    {t('View Details / Ask About This Course')} {isUrdu ? '←' : '→'}
                  </button>
                </article>
              );
            })}
          </div>

          {/* Right Detail Panel */}
          <aside className="lg:col-span-4 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md sticky top-24">
            <div className="flex items-center justify-between">
              <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                {t(`Track ${selectedCourse.number}`)}
              </span>
              <span className="material-symbols-outlined text-primary" aria-hidden="true">
                {selectedCourse.icon}
              </span>
            </div>
            <h2 className="font-headline text-headline-md text-navy">
              {t(selectedCourse.title)}
              {selectedCourse.id === 'ms-office' ? ` — ${t(msModule)}` : ''}
            </h2>
            <p className="font-body text-body-md text-muted">{t(selectedCourse.overview)}</p>

            {selectedCourse.submodules && (
              <div className="flex flex-col gap-1.5">
                <span className="text-label-sm text-navy font-semibold">{t('Selectable MS Office Modules')}</span>
                <div className="flex gap-1.5">
                  {selectedCourse.submodules.map((mod) => (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setMsModule(mod)}
                      className={`flex-1 py-1.5 rounded-DEFAULT text-label-sm border ${
                        msModule === mod
                          ? 'bg-navy text-on-navy border-navy'
                          : 'bg-surface-subtle text-navy border-border'
                      }`}
                    >
                      {t(mod)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-border pt-3 flex flex-col gap-2">
              <h3 className="font-headline text-label-lg text-navy">{t('Curriculum Highlights')}</h3>
              <ul className="flex flex-col gap-1.5 text-body-md text-muted">
                {selectedCourse.syllabusTopics.map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <span className="material-symbols-outlined text-primary text-[16px] mt-1" aria-hidden="true">
                      check_circle
                    </span>
                    <span>{t(topic)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-surface-subtle border border-border rounded-lg p-3 text-label-sm text-muted">
              {t('Note: Exact fees and batch seat availability are shared directly by Sadiqabad campus administration.')}
            </div>

            <Link
              to={
                selectedCourse.id === 'ms-office'
                  ? `/contact?course=${selectedCourse.id}&module=${msModule}`
                  : `/contact?course=${selectedCourse.id}`
              }
              className="w-full min-h-[44px] bg-primary text-on-primary rounded-DEFAULT flex items-center justify-center font-body text-label-lg hover:bg-navy"
            >
              {t('Ask About This Course')}
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';

interface Article {
  id: string;
  slug: string;
  title: string;
  titleUr: string;
  category: string;
  courseId: string;
  summary: string;
  summaryUr: string;
  readTime: string;
  publishedAt: string;
}

export const ResourcesPage: React.FC = () => {
  const { t, isUrdu } = useLanguage();
  const [articles, setArticles] = useState<Article[]>([]);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [activeArticle, setActiveArticle] = useState<Article | null>(null);
  const [copiedSlug, setCopiedSlug] = useState('');

  useEffect(() => {
    fetch('/api/public/resources')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { articles?: Article[] } | null) => {
        if (d?.articles) {
          setArticles(d.articles);
          setActiveArticle(d.articles[0] ?? null);
        }
      })
      .catch(() => {});
  }, []);

  const categories = ['ALL', ...Array.from(new Set(articles.map((a) => a.category)))];

  const filtered = articles.filter((a) => {
    const matchesCat = categoryFilter === 'ALL' || a.category === categoryFilter;
    const matchesQuery =
      !query.trim() ||
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.category.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleCopyGuideLink = (slug: string) => {
    const url = `${window.location.origin}/resources?guide=${encodeURIComponent(slug)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    window.setTimeout(() => setCopiedSlug(''), 2000);
  };

  return (
    <div className="py-gutter-xl lg:py-section">
      <div className="max-w-[1200px] mx-auto px-gutter-md lg:px-gutter-lg flex flex-col gap-gutter-xl">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-navy">
              {t('Blog & Learning Resources')}
            </h1>
            <p className="font-body text-body-md lg:text-body-lg text-muted">
              {t('Practical guides and bilingual study notes prepared by The Inspire Business Academy Sadiqabad.')}
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Search guides or topics...')}
            aria-label={t('Search guides or topics...')}
            className="w-full sm:w-72 min-h-[44px] rounded-DEFAULT border border-border bg-surface px-gutter-md text-body-md"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-label-sm border ${
                categoryFilter === cat
                  ? 'bg-primary text-on-primary border-primary'
                  : 'bg-surface border-border text-navy hover:bg-surface-subtle'
              }`}
            >
              {cat === 'ALL' ? t('All Topics') : cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-md">
            {filtered.map((art) => (
              <article
                key={art.id}
                className={`bg-surface border ${
                  activeArticle?.id === art.id ? 'border-primary' : 'border-border'
                } rounded-xl p-gutter-lg flex flex-col gap-gutter-sm`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-primary-soft text-on-primary-soft px-2.5 py-0.5 rounded-full text-label-sm">
                    {art.category}
                  </span>
                  <span className="font-mono text-label-sm text-muted" dir="ltr">
                    {art.publishedAt} · {art.readTime}
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm text-navy">
                  {isUrdu ? art.titleUr : art.title}
                </h2>
                <p className="font-body text-body-md text-muted">
                  {isUrdu ? art.summaryUr : art.summary}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveArticle(art)}
                  className="text-left font-body text-label-lg text-primary hover:underline w-fit"
                >
                  {t('Read Full Study Guide')}
                </button>
              </article>
            ))}
          </div>

          <aside className="lg:col-span-5 bg-surface border border-border rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            {activeArticle ? (
              <>
                <span className="bg-warm-gold-soft text-on-warm-gold-soft px-2.5 py-0.5 rounded-full text-label-sm w-fit">
                  {activeArticle.category}
                </span>
                <h2 className="font-headline text-headline-md text-navy">
                  {isUrdu ? activeArticle.titleUr : activeArticle.title}
                </h2>
                <p className="font-body text-body-md text-navy leading-relaxed">
                  {isUrdu ? activeArticle.summaryUr : activeArticle.summary}
                </p>
                <p className="font-body text-body-md text-muted">
                  {t(
                    'All academy students also receive structured lecture notes, practice files, and daily MCQ tests inside their batch workspace.'
                  )}
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    to="/typing-practice"
                    className="bg-primary text-on-primary px-4 py-2.5 rounded-DEFAULT text-label-lg"
                  >
                    {t('Try Public Typing Practice')}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopyGuideLink(activeArticle.slug)}
                    className="bg-surface-subtle border border-border text-navy px-4 py-2.5 rounded-DEFAULT text-label-sm"
                  >
                    {copiedSlug === activeArticle.slug ? t('Copied!') : t('Copy Guide Link')}
                  </button>
                  <Link
                    to="/contact"
                    className="bg-surface-subtle border border-border text-navy px-4 py-2.5 rounded-DEFAULT text-label-lg"
                  >
                    {t('Inquire About Classes')}
                  </Link>
                </div>
              </>
            ) : (
              <p className="text-body-md text-muted">{t('No resources matched your search.')}</p>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};

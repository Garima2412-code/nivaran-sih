import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Newspaper, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';
import Button from '../../components/common/Button';
import { LoadingState } from '../../components/common/LoadingState';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../context/LanguageContext';
import { getDepartmentNews } from '../../services/newsService';
import { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/grievanceHelpers';
import { pageTransition } from '../../utils/motion';

export default function DepartmentUpdatesPage() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [data, setData] = useState({ articles: [], isDemoFallback: false, hasLiveItems: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNews = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDepartmentNews();
      setData(res || { articles: [], isDemoFallback: false, hasLiveItems: false });
    } catch (err) {
      setError(extractApiError(err, 'Unable to load government updates.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D6CFC2] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
            Official Public Advisories
          </p>
          <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
            Department Updates &amp; Government News
          </h1>
          <p className="text-sm text-[#585751] mt-1">
            Public schemes, guidelines, and municipal notices filtered for {user?.department?.name || 'your department'}.
          </p>
        </div>

        <Button type="button" variant="outline" size="sm" onClick={fetchNews} loading={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </Button>
      </div>

      {data.isDemoFallback && !loading && (
        <div className="border border-[#D8C59E] bg-[#F2EBD9]/60 px-4 py-3 text-xs text-[#6B5427]">
          <strong>Demonstration Data Notice:</strong> Live external government RSS feeds were unavailable or returned no department-specific items. Displaying curated official portal reference updates below.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Fetching official department updates..." rows={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {(data.articles || []).map((article) => (
            <article
              key={article.id}
              className="border border-[#D6CFC2] bg-[#FAF8F4] p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#713B3B] font-semibold">
                    <Newspaper className="w-3.5 h-3.5" />
                    <span>{article.source}</span>
                  </span>
                  <span className="text-[11px] font-mono text-[#77766F]">
                    {formatDate(article.publishedAt, language)}
                  </span>
                </div>

                <h2 className="font-heading text-lg font-semibold text-[#242725] leading-snug">
                  {article.title}
                </h2>
                <p className="text-sm text-[#585751] leading-relaxed">{article.summary}</p>
              </div>

              <div className="pt-3 border-t border-[#E8E3D9] flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.1em] font-semibold text-[#77766F]">
                  {article.isDemoData ? 'Reference / Demo' : 'Live Official RSS'}
                </span>
                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#713B3B] hover:underline"
                >
                  <span>Visit Official Source</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </motion.div>
  );
}

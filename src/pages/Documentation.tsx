import { Link, Navigate, useParams } from "react-router";
import { RichText } from "@/components/RichText";
import { usePublishedDocumentation } from "@/hooks/usePublishedDocumentation";
import { getMediaUrl } from "@/lib/media";

export default function Documentation() {
  const { slug } = useParams();
  const { items, loading, error } = usePublishedDocumentation();

  const page = slug ? items.find((item) => item.slug === slug) : null;
  if (!loading && !error && slug && !page) return <Navigate to="/dokumentasi" replace />;

  return (
    <section className="section">
      <div className="container content-page">
        <p className="section-kicker">PANDUAN FINWISE</p>
        {page ? (
          <article className="documentation-article">
            <Link className="inline-link" to="/dokumentasi">← Semua dokumentasi</Link>
            <h1 className="content-page-title">{page.title}</h1>
            {page.summary && <p className="content-page-lead">{page.summary}</p>}
            {page.cover_image && <img className="documentation-cover" src={getMediaUrl(page.cover_image)} alt="" />}
            <RichText text={page.content} />
          </article>
        ) : (
          <>
            <h1 className="content-page-title">Dokumentasi</h1>
            <p className="content-page-lead">Panduan dan informasi penggunaan Finwise.</p>
            {loading && <p className="lesson-empty">Memuat dokumentasi…</p>}
            {error && <p className="content-state error" role="alert">{error}</p>}
            {!loading && !error && items.length === 0 && (
              <p className="content-state">Belum ada dokumentasi yang diterbitkan.</p>
            )}
            <div className="documentation-grid">
              {items.map((item) => (
                <Link className="documentation-card" to={`/dokumentasi/${item.slug}`} key={item.id}>
                  {item.cover_image && <img src={getMediaUrl(item.cover_image)} alt="" loading="lazy" />}
                  <h2>{item.title}</h2>
                  {item.summary && <p>{item.summary}</p>}
                  <span>Baca dokumentasi →</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

import { Link } from "react-router";
import { usePublishedDocumentation } from "@/hooks/usePublishedDocumentation";
import { getMediaUrl } from "@/lib/media";

export function HomeDocumentationGallery() {
  const { items, loading, error } = usePublishedDocumentation();
  const photos = items.filter((item) => item.cover_image);

  const renderCard = (item: (typeof photos)[number], decorative = false) => (
    <Link
      aria-hidden={decorative}
      className="home-documentation-card"
      key={`${decorative ? "duplicate-" : ""}${item.id}`}
      tabIndex={decorative ? -1 : undefined}
      to={`/dokumentasi/${item.slug}`}
    >
      <img
        src={getMediaUrl(item.cover_image)}
        alt={decorative ? "" : item.title}
        loading="lazy"
      />
      <span className="home-documentation-card-caption">
        <small>DOKUMENTASI FINWISE</small>
        <b>{item.title}</b>
        {item.summary && <span>{item.summary}</span>}
      </span>
    </Link>
  );

  return (
    <section className="section home-documentation-section">
      <div className="container">
        <div className="home-documentation-heading">
          <p className="section-kicker">DOKUMENTASI FINWISE</p>
          <h2 className="home-documentation-title">
            Cerita dan panduan untuk langkah finansialmu
          </h2>
        </div>

        {loading && <p className="lesson-empty">Memuat dokumentasi…</p>}
        {error && (
          <p className="content-state error" role="alert">
            {error}
          </p>
        )}
        {!loading && !error && photos.length === 0 && (
          <p className="home-documentation-empty">
            Foto dokumentasi akan tampil di sini setelah dokumentasi dengan
            gambar sampul diterbitkan.
          </p>
        )}
        {!loading && !error && photos.length > 0 && (
          <div
            className="home-documentation-viewport"
            aria-label="Galeri dokumentasi Finwise"
          >
            <div
              className={`home-documentation-track${photos.length < 2 ? " is-static" : ""}`}
            >
              <div className="home-documentation-group">
                {photos.map((item) => renderCard(item))}
              </div>
              {photos.length > 1 && (
                <div className="home-documentation-group" aria-hidden="true">
                  {photos.map((item) => renderCard(item, true))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

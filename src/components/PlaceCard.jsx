const STATUS_LABELS = { open: 'OPEN', closed: 'CLOSED', unknown: 'HOURS N/A' };

function displayHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function toTelHref(value) {
  return `tel:${String(value).replace(/[^\d+]/g, '')}`;
}

export default function PlaceCard({ place, info }) {
  const { status, duty, todayHours } = info;

  return (
    <article className="card">
      <header className="card__header">
        <div>
          <h3 className="card__title">{place.name}</h3>
          {place.category && <p className="card__category">{place.category}</p>}
        </div>
        <div className="badges">
          <span className={`badge badge--${status}`}>{STATUS_LABELS[status]}</span>
          {duty.isNightDuty && (
            <span className={`badge badge--duty badge--duty-${duty.kind}`}>{duty.label}</span>
          )}
          {place.isDemo && <span className="badge badge--demo">DEMO</span>}
        </div>
      </header>

      <dl className="card__details">
        {place.address && (
          <div>
            <dt>Address</dt>
            <dd>{place.address}</dd>
          </div>
        )}
        <div>
          <dt>Today</dt>
          <dd>{todayHours || 'Opening hours not listed'}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>
            {place.phone ? (
              <a href={toTelHref(place.phoneHref || place.phone)}>{place.phone}</a>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>Website</dt>
          <dd>
            {place.website ? (
              <a href={place.website} target="_blank" rel="noopener noreferrer">
                {displayHost(place.website)}
              </a>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div>
          <dt>Rating</dt>
          <dd>
            {place.rating !== null
              ? `★ ${place.rating.toFixed(1)}${
                  place.reviews !== null ? ` (${place.reviews.toLocaleString('en-US')} reviews)` : ''
                }`
              : 'No rating yet'}
          </dd>
        </div>
      </dl>

      <footer className="card__footer">
        {place.mapsUrl ? (
          <a className="btn btn--maps" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">
            Open in Google Maps
          </a>
        ) : (
          <span className="muted">No Google Maps link</span>
        )}
      </footer>
    </article>
  );
}

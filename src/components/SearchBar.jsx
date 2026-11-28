import {
  CATEGORY_PRESETS,
  CITIES_BY_REGION,
  ALL_MOROCCO,
  getCityById,
} from '../data/moroccoCities';

export default function SearchBar({
  query,
  onQueryChange,
  cityId,
  onCityChange,
  area,
  onAreaChange,
  presetId,
  onPresetSelect,
  openNowOnly,
  onOpenNowChange,
  nightDutyOnly,
  onNightDutyChange,
  onSubmit,
  loading,
}) {
  const city = getCityById(cityId);

  return (
    <form className="searchbar" onSubmit={onSubmit}>
      <div className="searchbar__row">
        <label className="field field--grow">
          <span>What are you looking for?</span>
          <input
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="e.g. pharmacie de garde, agence immobilière, garage…"
          />
        </label>

        <label className="field">
          <span>City</span>
          <select value={cityId} onChange={(event) => onCityChange(event.target.value)}>
            <option value={ALL_MOROCCO.id}>{ALL_MOROCCO.label}</option>
            {CITIES_BY_REGION.map((group) => (
              <optgroup key={group.region} label={group.region}>
                {group.cities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Neighborhood</span>
          <select
            value={area}
            onChange={(event) => onAreaChange(event.target.value)}
            disabled={city.areas.length === 0}
          >
            <option value="">All neighborhoods</option>
            {city.areas.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </div>

      <div className="chips" role="group" aria-label="Quick categories">
        {CATEGORY_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`chip${preset.id === presetId ? ' chip--active' : ''}`}
            aria-pressed={preset.id === presetId}
            onClick={() => onPresetSelect(preset.id)}
          >
            <span aria-hidden="true">{preset.icon}</span> {preset.label}
          </button>
        ))}
      </div>

      <div className="toggles">
        <label className="toggle">
          <input
            type="checkbox"
            checked={openNowOnly}
            onChange={(event) => onOpenNowChange(event.target.checked)}
          />
          <span>Open now</span>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={nightDutyOnly}
            onChange={(event) => onNightDutyChange(event.target.checked)}
          />
          <span>Night duty / open late (7irasa layliya)</span>
        </label>
      </div>
    </form>
  );
}

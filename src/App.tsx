import { useEffect, useState } from 'react';
import getPage from './api/content';
import type { Block, Product } from './api/data-type';
import './styles.css';

const MAX_SELECTIONS = 2;
const MIN_SIMILARITY_MATCHES = 3;
const ONE_HOUR_IN_MS = 60 * 60 * 1000;

type LoadState = 'loading' | 'ready' | 'error';

type SimilarityMatch = {
  label: string;
  detail: string;
};

type ComparisonResult = {
  isSimilar: boolean;
  matches: SimilarityMatch[];
};

function escapeSvgText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTitle(
  title: string,
  maxLineLength: number,
  maxLines: number,
): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const nextLine = currentLine ? `${currentLine} ${word}` : word;

    if (nextLine.length <= maxLineLength) {
      currentLine = nextLine;
      continue;
    }

    if (currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      lines.push(word.slice(0, maxLineLength));
      currentLine = word.slice(maxLineLength);
    }

    if (lines.length === maxLines) {
      return lines.map((line, index) =>
        index === maxLines - 1
          ? `${line.slice(0, Math.max(0, maxLineLength - 3))}...`
          : line,
      );
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  if (lines.length > maxLines) {
    return lines
      .slice(0, maxLines)
      .map((line, index) =>
        index === maxLines - 1
          ? `${line.slice(0, Math.max(0, maxLineLength - 3))}...`
          : line,
      );
  }

  return lines;
}

function getImageTemplate(blocks: Block[]): string {
  return (
    blocks
      .flatMap((block) => block.templates)
      .find((template) => template.type === 'image')?.href ?? ''
  );
}

function buildRemoteImageUrl(template: string, movie: Product): string {
  const posterText = movie.path;
  const pathResolvedTemplate = template.replace(
    '{path}',
    encodeURIComponent(movie.path),
  );

  try {
    const url = new URL(pathResolvedTemplate);

    if (url.searchParams.get('text') === '{title}') {
      url.searchParams.set('text', posterText);
      return url.toString();
    }
  } catch {
    // Fall back to token replacement when the template is not a valid absolute URL.
  }

  return pathResolvedTemplate.replace(
    '{title}',
    encodeURIComponent(posterText),
  );
}

function buildFallbackPosterUrl(movie: Product): string {
  const titleLines = wrapTitle(movie.title, 16, 4);
  const titleMarkup = titleLines
    .map(
      (line, index) =>
        `<tspan x="24" dy="${index === 0 ? 0 : 24}">${escapeSvgText(line)}</tspan>`,
    )
    .join('');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" role="img" aria-label="${escapeSvgText(movie.title)} poster fallback">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f6dcc6" />
          <stop offset="100%" stop-color="#cb6d4b" />
        </linearGradient>
      </defs>
      <rect width="240" height="320" rx="24" fill="url(#bg)" />
      <rect x="18" y="18" width="204" height="284" rx="20" fill="rgba(255,250,242,0.22)" stroke="rgba(255,250,242,0.5)" />
      <circle cx="188" cy="56" r="26" fill="rgba(255,250,242,0.28)" />
      <circle cx="62" cy="258" r="38" fill="rgba(255,250,242,0.16)" />
      <text x="24" y="46" font-size="13" font-weight="700" letter-spacing="1.5" fill="#8d321d" font-family="Arial, sans-serif">MOVIE</text>
      <text x="24" y="150" font-size="25" font-weight="700" fill="#241a12" font-family="Arial, sans-serif">${titleMarkup}</text>
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function getPosterUrl(template: string, movie: Product): string {
  if (!template) {
    return buildFallbackPosterUrl(movie);
  }
  return buildRemoteImageUrl(template, movie);
}

function getRoundedImdbRating(movie: Product): number | null {
  if (!movie.imdb?.rating) {
    return null;
  }

  const rating = Number.parseFloat(movie.imdb.rating);
  return Number.isNaN(rating) ? null : Math.round(rating);
}

function getDurationBandLabel(durationInMilliseconds: number): string {
  if (durationInMilliseconds < ONE_HOUR_IN_MS) {
    return 'Under 1 hour';
  }

  if (durationInMilliseconds < ONE_HOUR_IN_MS * 2) {
    return '1 to under 2 hours';
  }

  return '2 hours or longer';
}

// The payload is slightly inconsistent: a few movies expose `participants` instead of `actors`.
function getCastMembers(movie: Product): string[] {
  return (movie.people.actors ?? movie.people.participants ?? [])
    .map((name) => name.trim())
    .filter(Boolean);
}

function getSharedCast(firstMovie: Product, secondMovie: Product): string[] {
  const castLookup = new Map(
    getCastMembers(firstMovie).map((actor) => [
      actor.toLocaleLowerCase(),
      actor,
    ]),
  );

  return getCastMembers(secondMovie).reduce<string[]>((sharedActors, actor) => {
    const actorKey = actor.toLocaleLowerCase();
    const matchedActor = castLookup.get(actorKey);

    if (!matchedActor) {
      return sharedActors;
    }

    if (
      sharedActors.some(
        (existingActor) => existingActor.toLocaleLowerCase() === actorKey,
      )
    ) {
      return sharedActors;
    }

    return [...sharedActors, matchedActor];
  }, []);
}

// Returning the matched properties instead of a bare boolean keeps the verdict and explanation in sync.
function compareMovies(
  firstMovie: Product,
  secondMovie: Product,
): ComparisonResult {
  const matches: SimilarityMatch[] = [];

  if (firstMovie.production.year === secondMovie.production.year) {
    matches.push({
      label: 'Production year',
      detail: `Both movies were released in ${firstMovie.production.year}.`,
    });
  }

  if (firstMovie.parentalRating === secondMovie.parentalRating) {
    matches.push({
      label: 'Parental rating',
      detail: `Both movies are rated ${firstMovie.parentalRating}.`,
    });
  }

  const firstImdbRating = getRoundedImdbRating(firstMovie);
  const secondImdbRating = getRoundedImdbRating(secondMovie);

  if (firstImdbRating !== null && firstImdbRating === secondImdbRating) {
    matches.push({
      label: 'IMDb rating',
      detail: `Rounded IMDb rating matches at ${firstImdbRating}/10.`,
    });
  }

  const sharedCast = getSharedCast(firstMovie, secondMovie);

  if (sharedCast.length > 0) {
    matches.push({
      label: 'Shared cast',
      detail: `At least one actor overlaps: ${sharedCast.slice(0, 3).join(', ')}${
        sharedCast.length > 3 ? ', ...' : ''
      }.`,
    });
  }

  const firstDurationBand = getDurationBandLabel(
    firstMovie.duration.milliseconds,
  );
  const secondDurationBand = getDurationBandLabel(
    secondMovie.duration.milliseconds,
  );

  if (firstDurationBand === secondDurationBand) {
    matches.push({
      label: 'Duration band',
      detail: `Both movies fall in the "${firstDurationBand}" group.`,
    });
  }

  return {
    isSimilar: matches.length >= MIN_SIMILARITY_MATCHES,
    matches,
  };
}

type MoviePosterProps = {
  alt: string;
  className: string;
  imageTemplate: string;
  movie: Product;
};

function MoviePoster({
  alt,
  className,
  imageTemplate,
  movie,
}: MoviePosterProps) {
  const fallbackPosterUrl = buildFallbackPosterUrl(movie);

  return (
    <img
      alt={alt}
      className={className}
      onError={(event) => {
        if (event.currentTarget.src !== fallbackPosterUrl) {
          event.currentTarget.src = fallbackPosterUrl;
        }
      }}
      src={getPosterUrl(imageTemplate, movie)}
    />
  );
}

type FeaturedMovieProps = {
  imageTemplate: string;
  movie?: Product;
  slotLabel: string;
};

function FeaturedMovie({
  imageTemplate,
  movie,
  slotLabel,
}: FeaturedMovieProps) {
  if (!movie) {
    return (
      <article
        className="featured-movie featured-movie--empty"
        aria-label={`${slotLabel} placeholder`}
      >
        <p className="featured-movie__slot">{slotLabel}</p>
        <p className="featured-movie__hint">
          Select a movie from the grid below.
        </p>
      </article>
    );
  }

  return (
    <article className="featured-movie">
      <MoviePoster
        alt={`${movie.title} poster`}
        className="featured-movie__image"
        imageTemplate={imageTemplate}
        movie={movie}
      />
      <div className="featured-movie__body">
        <p className="featured-movie__slot">{slotLabel}</p>
        <h2 className="featured-movie__title">{movie.title}</h2>
        <p className="featured-movie__meta">
          {movie.production.year} • {movie.duration.readable} • Rated{' '}
          {movie.parentalRating}
        </p>
      </div>
    </article>
  );
}

type MovieCardProps = {
  imageTemplate: string;
  isLocked: boolean;
  isSelected: boolean;
  onToggle: () => void;
  selectionIndex: number;
  movie: Product;
};

function MovieCard({
  imageTemplate,
  isLocked,
  isSelected,
  onToggle,
  selectionIndex,
  movie,
}: MovieCardProps) {
  return (
    <li className="movie-grid__item">
      <button
        aria-label={`${isSelected ? 'Deselect' : 'Select'} ${movie.title}`}
        aria-pressed={isSelected}
        className={`movie-card${isSelected ? ' movie-card--selected' : ''}${isLocked ? ' movie-card--locked' : ''}`}
        onClick={onToggle}
        type="button"
      >
        <div className="movie-card__poster-wrapper">
          <MoviePoster
            alt={`${movie.title} poster`}
            className="movie-card__poster"
            imageTemplate={imageTemplate}
            movie={movie}
          />
          <span
            className={`movie-card__badge${isLocked ? ' movie-card__badge--locked' : ''}`}
          >
            {isSelected ? `Selected ${selectionIndex}` : movie.parentalRating}
          </span>
        </div>
        <div className="movie-card__body">
          <h3 className="movie-card__title">{movie.title}</h3>
          <p className="movie-card__meta">
            {movie.production.year} • {movie.duration.readable}
          </p>
        </div>
      </button>
    </li>
  );
}

export default function App() {
  const [imageTemplate, setImageTemplate] = useState('');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [movies, setMovies] = useState<Product[]>([]);
  // Keep selection as ids so the state stays stable if the movie list is re-fetched or reordered.
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    let isActive = true;

    async function loadMovies() {
      try {
        setLoadState('loading');
        const page = await getPage();

        if (!isActive) {
          return;
        }

        // Normalize the API response once at the boundary so the render path can stay UI-focused.
        const nextMovies = page.blocks
          .flatMap((block) => block.products)
          .filter((product) => product.type === 'movie');
        const nextImageTemplate = getImageTemplate(page.blocks);

        setMovies(nextMovies);
        setImageTemplate(nextImageTemplate);
        setLoadState('ready');
      } catch {
        if (isActive) {
          setLoadState('error');
        }
      }
    }

    loadMovies();

    return () => {
      isActive = false;
    };
  }, []);

  const selectedMovies = selectedIds
    .map((selectedId) => movies.find((movie) => movie.guid === selectedId))
    .filter((movie): movie is Product => Boolean(movie));

  const comparison =
    selectedMovies.length === MAX_SELECTIONS
      ? compareMovies(selectedMovies[0], selectedMovies[1])
      : null;

  const hasSelectionLimit = selectedIds.length === MAX_SELECTIONS;

  function toggleSelection(movieId: string) {
    setSelectedIds((currentSelection) => {
      if (currentSelection.includes(movieId)) {
        return currentSelection.filter((selectedId) => selectedId !== movieId);
      }

      if (currentSelection.length === MAX_SELECTIONS) {
        return currentSelection;
      }

      return [...currentSelection, movieId];
    });
  }

  function resetSelection() {
    setSelectedIds([]);
  }

  return (
    <main className="App">
      <header className="hero">
        <p className="hero__eyebrow">Viaplay comparison challenge</p>
        <h1>Are these similar?</h1>
        <p className="hero__subtitle">
          Select two movies to compare production year, parental rating, rounded
          IMDb score, shared cast, and duration band.
        </p>
      </header>

      {loadState === 'loading' ? (
        <section className="status-panel">
          <p className="status-panel__title">Loading movie catalog...</p>
          <p className="status-panel__body">
            Fetching the Viaplay movies from the provided content service.
          </p>
        </section>
      ) : null}

      {loadState === 'error' ? (
        <section className="status-panel status-panel--error">
          <p className="status-panel__title">
            Unable to load the movie catalog.
          </p>
          <p className="status-panel__body">
            Try refreshing the page. The UI expects the content service to
            return a list block with movie products and image templates.
          </p>
        </section>
      ) : null}

      {loadState === 'ready' ? (
        <>
          <section
            className="comparison-shell"
            aria-labelledby="comparison-title"
          >
            <FeaturedMovie
              imageTemplate={imageTemplate}
              movie={selectedMovies[0]}
              slotLabel="First selection"
            />

            <div className="comparison-summary" aria-live="polite">
              <p className="comparison-summary__eyebrow">Similarity verdict</p>
              <h2 id="comparison-title" className="comparison-summary__title">
                {comparison
                  ? comparison.isSimilar
                    ? 'Yes, these movies are similar.'
                    : 'Not yet similar.'
                  : selectedMovies.length === 1
                    ? 'Choose one more movie.'
                    : 'Select any two movies below.'}
              </h2>

              <p
                className={`comparison-summary__pill${
                  comparison
                    ? comparison.isSimilar
                      ? ' comparison-summary__pill--match'
                      : ' comparison-summary__pill--miss'
                    : ''
                }`}
              >
                {comparison
                  ? `${comparison.matches.length} / 5 shared properties`
                  : `${selectedMovies.length} / 2 movies selected`}
              </p>

              <p className="comparison-summary__copy">
                {comparison
                  ? comparison.isSimilar
                    ? 'The pair meets the current threshold of three shared properties.'
                    : 'They need at least three matching properties to count as similar.'
                  : 'You can click a selected card again to swap it out without using reset.'}
              </p>

              <button
                className="comparison-summary__reset"
                disabled={selectedIds.length === 0}
                onClick={resetSelection}
                type="button"
              >
                Reset selection
              </button>

              <section
                className="similarities-panel"
                aria-labelledby="similarities-title"
              >
                <h3 id="similarities-title">Matching properties</h3>

                {comparison ? (
                  comparison.matches.length > 0 ? (
                    <ul className="similarities-panel__list">
                      {comparison.matches.map((match) => (
                        <li
                          className="similarities-panel__item"
                          key={match.label}
                        >
                          <strong>{match.label}:</strong> {match.detail}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="similarities-panel__empty">
                      No shared properties yet across the five comparison rules.
                    </p>
                  )
                ) : (
                  <p className="similarities-panel__empty">
                    The comparison highlights exactly which rules match instead
                    of only returning a yes or no verdict.
                  </p>
                )}
              </section>
            </div>

            <FeaturedMovie
              imageTemplate={imageTemplate}
              movie={selectedMovies[1]}
              slotLabel="Second selection"
            />
          </section>

          <section className="catalog" aria-labelledby="catalog-title">
            <div className="catalog__header">
              <div>
                <p className="catalog__eyebrow">Movie catalog</p>
                <h2 id="catalog-title">Pick a pair to compare</h2>
                <p className="catalog__copy">
                  Select up to two movies. Once the pair is complete, deselect
                  one of them or use reset to try a different comparison.
                </p>
              </div>
              <p className="catalog__counter">
                {selectedIds.length} / 2 selected
              </p>
            </div>

            {hasSelectionLimit ? (
              <p className="catalog__note">
                Selection is full. Deselect one of the chosen movies or reset
                the pair to continue.
              </p>
            ) : null}

            <ul className="movie-grid">
              {movies.map((movie) => {
                const selectionIndex = selectedIds.indexOf(movie.guid) + 1;
                const isSelected = selectionIndex > 0;

                return (
                  <MovieCard
                    imageTemplate={imageTemplate}
                    isLocked={hasSelectionLimit && !isSelected}
                    isSelected={isSelected}
                    key={movie.guid}
                    movie={movie}
                    onToggle={() => toggleSelection(movie.guid)}
                    selectionIndex={selectionIndex}
                  />
                );
              })}
            </ul>
          </section>
        </>
      ) : null}
    </main>
  );
}

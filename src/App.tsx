import { useEffect, useState } from 'react';
import getPage from './api/content';
import type { Product } from './api/data-type';
import ComparisonSummary from './components/ComparisonSummary';
import FeaturedMovie from './components/FeaturedMovie';
import MovieCard from './components/MovieCard';
import { MAX_SELECTIONS } from './constants';
import type { LoadState } from './types';
import { compareMovies } from './utils/comparison';
import { getImageTemplate } from './utils/poster';
import './styles.css';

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

            <ComparisonSummary
              comparison={comparison}
              selectedCount={selectedMovies.length}
              selectionCount={selectedIds.length}
              onReset={resetSelection}
            />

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

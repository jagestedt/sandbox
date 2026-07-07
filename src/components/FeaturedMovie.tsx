import type { Product } from '../api/data-type';
import MoviePoster from './MoviePoster';

type FeaturedMovieProps = {
  imageTemplate: string;
  movie?: Product;
  slotLabel: string;
};

export default function FeaturedMovie({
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

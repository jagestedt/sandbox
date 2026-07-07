import type { Product } from '../api/data-type';
import MoviePoster from './MoviePoster';

type MovieCardProps = {
  imageTemplate: string;
  isLocked: boolean;
  isSelected: boolean;
  onToggle: () => void;
  selectionIndex: number;
  movie: Product;
};

export default function MovieCard({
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

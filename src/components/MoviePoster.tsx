import type { Product } from '../api/data-type';
import { buildFallbackPosterUrl, getPosterUrl } from '../utils/poster';

type MoviePosterProps = {
  alt: string;
  className: string;
  imageTemplate: string;
  movie: Product;
};

export default function MoviePoster({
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

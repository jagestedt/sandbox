import type { Product } from '../api/data-type';
import { MIN_SIMILARITY_MATCHES, ONE_HOUR_IN_MS } from '../constants';
import type { ComparisonResult, SimilarityMatch } from '../types';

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
export function compareMovies(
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

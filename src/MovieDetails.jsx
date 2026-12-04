import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "./supabaseClient";
import "./MovieDetails.css";
import Auth from "./Auth";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const BACKDROP_URL = "https://image.tmdb.org/t/p/original";

function MovieDetails() {
  const { id } = useParams();

  const [movie, setMovie] = useState(null);
  const [credits, setCredits] = useState(null);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviews, setReviews] = useState([]);
  const averageRating =
    reviews.length > 0
      ? (
        reviews.reduce((total, item) => total + Number(item.rating), 0) /
        reviews.length
      ).toFixed(1)
      : "0.0";
  const [currentUser, setCurrentUser] = useState(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [watchlistMessage, setWatchlistMessage] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(0);
  const [editReviewText, setEditReviewText] = useState("");
  useEffect(() => {
    const fetchCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);
    };

    fetchCurrentUser();
  }, []);
  useEffect(() => {
    const fetchReviews = async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("movie_id", id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching reviews:", error.message);
        return;
      }

      setReviews(data || []);
    };

    fetchReviews();
  }, [id]);
  useEffect(() => {
    const checkWatchlist = async () => {
      if (!currentUser || !id) return;

      const { data, error } = await supabase
        .from("watchlist")
        .select("id")
        .eq("user_id", currentUser.id)
        .eq("movie_id", Number(id))
        .maybeSingle();

      if (error) {
        console.error("Watchlist check failed:", error.message);
        return;
      }

      setIsInWatchlist(!!data);
    };

    checkWatchlist();
  }, [id, currentUser]);
  const handleAddToWatchlist = async () => {
    if (!currentUser) {
      setShowAuth(true);
      return;
    }

    setWatchlistLoading(true);
    setWatchlistMessage("");

    if (isInWatchlist) {
      setWatchlistMessage("This movie is already in your Watchlist.");
      setWatchlistLoading(false);
      return;
    }

    const { error } = await supabase.from("watchlist").insert({
      user_id: currentUser.id,
      movie_id: movie.id,
      movie_title: movie.title,
      poster_path: movie.poster_path,
      release_date: movie.release_date,
      vote_average: movie.vote_average,
    });

    if (error) {
      setWatchlistMessage(error.message);
    } else {
      setIsInWatchlist(true);
      setWatchlistMessage("Movie added to your Watchlist!");
    }

    setWatchlistLoading(false);
  };
  const handleSubmitReview = async (e) => {

    e.preventDefault();

    setReviewMessage("");

    if (userRating === 0) {
      setReviewMessage("Please select a star rating.");
      return;
    }

    if (!reviewText.trim()) {
      setReviewMessage("Please write a review.");
      return;
    }

    setReviewLoading(true);

    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      setReviewMessage("Please log in to submit a review.");
      setReviewLoading(false);
      return;
    }

    const { error } = await supabase.from("reviews").insert({
      movie_id: id,
      movie_title: movie.title,
      user_id: user.id,
      username: user.email?.split("@")[0] || "User",
      rating: userRating,
      review: reviewText.trim(),
    });

    if (error) {
      if (error.code === "23505") {
        setReviewMessage(
          "You have already reviewed this movie. You can edit your existing review."
        );
      } else {
        setReviewMessage(error.message);
      }
      return;
    } else {
      setReviewMessage("Review submitted successfully!");
      setUserRating(0);
      setReviewText("");

      const { data } = await supabase
        .from("reviews")
        .select("*")
        .eq("movie_id", id)
        .order("created_at", { ascending: false });

      setReviews(data || []);
    }

    setReviewLoading(false);
  };
  const handleEditReview = async (reviewId) => {
    if (editRating === 0) {
      setReviewMessage("Please select a rating.");
      return;
    }

    if (!editReviewText.trim()) {
      setReviewMessage("Please write a review.");
      return;
    }

    const { error } = await supabase
      .from("reviews")
      .update({
        rating: editRating,
        review: editReviewText.trim(),
      })
      .eq("id", reviewId)
      .eq("user_id", currentUser.id);

    if (error) {
      if (error.code === "23505") {
        setReviewMessage("You have already reviewed this movie. You can edit your existing review.");
      } else {
        setReviewMessage(error.message);
      }
      return;
    }

    setEditingReviewId(null);
    setReviewMessage("Review updated successfully!");

    const { data } = await supabase
      .from("reviews")
      .select("*")
      .eq("movie_id", id)
      .order("created_at", { ascending: false });

    setReviews(data || []);
  };
  const handleDeleteReview = async (reviewId) => {
    const confirmed = window.confirm("Are you sure you want to delete this review?");

    if (!confirmed) return;

    const { error } = await supabase
      .from("reviews")
      .delete()
      .eq("id", reviewId)
      .eq("user_id", currentUser.id);

    if (error) {
      setReviewMessage(error.message);
      return;
    }

    setReviews((prev) => prev.filter((review) => review.id !== reviewId));
    setReviewMessage("Review deleted successfully!");
  };

  useEffect(() => {
    let cancelled = false;

    async function fetchMovieDetails() {
      setLoading(true);
      setError("");

      try {
        const responses = await Promise.all([
          fetch(`${API_URL}/movie/${id}?api_key=${API_KEY}&language=en-US`),
          fetch(`${API_URL}/movie/${id}/credits?api_key=${API_KEY}&language=en-US`),
          fetch(`${API_URL}/movie/${id}/similar?api_key=${API_KEY}&language=en-US&page=1`),
        ]);

        if (responses.some((response) => !response.ok)) {
          throw new Error(
            "Unable to load movie information. Please try again."
          );
        }

        const [movieData, creditsData, similarData] = await Promise.all(
          responses.map((response) => response.json())
        );

        if (!cancelled) {
          setMovie(movieData);
          setCredits(creditsData);
          setSimilarMovies(similarData.results || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (API_KEY && id) {
      fetchMovieDetails();
    } else {
      setError("TMDB API key is missing. Check your .env file.");
      setLoading(false);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="details-status">
        <div className="details-spinner" />
        <p>Loading movie details...</p>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="details-status">
        <h2>Unable to load movie</h2>
        <p>{error || "Movie information is unavailable."}</p>
        <Link to="/" className="details-back-button">
          ← Back to CineSphere
        </Link>
      </div>
    );
  }

  const director = credits?.crew?.find(
    (person) => person.job === "Director"
  );

  const writers = credits?.crew?.filter((person) =>
    ["Writer", "Screenplay", "Story"].includes(person.job)
  );

  const cast = credits?.cast?.slice(0, 12) || [];

  const formatRuntime = (minutes) => {
    if (!minutes) return "Not available";

    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return hours > 0
      ? `${hours}h ${remainingMinutes}m`
      : `${remainingMinutes}m`;
  };

  const formatDate = (date) => {
    if (!date) return "Not announced";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };


  return (
    <>
      {showAuth && <Auth onClose={() => setShowAuth(false)} />}

      <div className="movie-details-page">
        <header className="details-navbar">
          <Link to="/" className="details-logo">
            Cine<span>Sphere</span>
          </Link>

          <Link to="/" className="details-back-button">
            ← Back to Movies
          </Link>
        </header>

        <section
          className="details-hero"
          style={
            movie.backdrop_path
              ? {
                backgroundImage: `linear-gradient(90deg, #080b16 5%, rgba(8,11,22,.88) 45%, rgba(8,11,22,.35) 100%), linear-gradient(0deg, #080b16 0%, transparent 65%), url(${BACKDROP_URL}${movie.backdrop_path})`,
              }
              : undefined
          }
        >
          <div className="details-hero-content">
            <div className="details-poster-wrapper">
              {movie.poster_path ? (
                <img
                  className="details-main-poster"
                  src={`${IMAGE_URL}${movie.poster_path}`}
                  alt={`${movie.title} poster`}
                />
              ) : (
                <div className="details-poster-placeholder">
                  No poster available
                </div>
              )}
            </div>

            <div className="details-heading">
              <p className="details-eyebrow">CINESPHERE MOVIE PROFILE</p>

              <h1>{movie.title}</h1>

              {movie.tagline && (
                <p className="details-tagline">“{movie.tagline}”</p>
              )}

              <div className="details-rating">
                <span>★</span>
                <strong>
                  {typeof movie.vote_average === "number"
                    ? movie.vote_average.toFixed(1)
                    : "N/A"}
                </strong>
                <span className="details-rating-muted">/ 10</span>
                <span className="details-vote-count">
                  ({movie.vote_count?.toLocaleString("en-IN") || 0} votes)
                </span>
              </div>

              <div className="details-quick-facts">
                <span>{formatDate(movie.release_date)}</span>
                <span>{formatRuntime(movie.runtime)}</span>
                <span>{movie.status || "Status unavailable"}</span>
              </div>

              <div className="details-genres">
                {movie.genres?.map((genre) => (
                  <span key={genre.id}>{genre.name}</span>
                ))}
              </div>
              <button
                className="details-watchlist-button"
                onClick={handleAddToWatchlist}
                disabled={watchlistLoading || isInWatchlist}
              >
                {watchlistLoading
                  ? "Adding..."
                  : isInWatchlist
                    ? "✓ Added to Watchlist"
                    : "+ Add to Watchlist"}
              </button>

              {watchlistMessage && (
                <p className="watchlist-message">{watchlistMessage}</p>
              )}

              <a href="#movie-overview" className="details-explore-button">
                Explore Movie ↓
              </a>
            </div>
          </div>
        </section>

        <main className="details-main">
          <section id="movie-overview" className="details-section">
            <p className="details-eyebrow">THE STORY</p>
            <h2>Movie Overview</h2>

            <p className="details-overview">
              {movie.overview || "No overview is available for this movie."}
            </p>
          </section>

          <section className="details-section">
            <p className="details-eyebrow">BEHIND THE MOVIE</p>
            <h2>Movie Information</h2>

            <div className="details-info-grid">
              <div className="details-info-card">
                <span>Original Title</span>
                <strong>{movie.original_title || movie.title}</strong>
              </div>

              <div className="details-info-card">
                <span>Original Language</span>
                <strong>
                  {movie.original_language?.toUpperCase() || "Unknown"}
                </strong>
              </div>

              <div className="details-info-card">
                <span>Runtime</span>
                <strong>{formatRuntime(movie.runtime)}</strong>
              </div>

              <div className="details-info-card">
                <span>Release Date</span>
                <strong>{formatDate(movie.release_date)}</strong>
              </div>

              <div className="details-info-card">
                <span>Budget</span>
                <strong>
                  {movie.budget
                    ? new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      maximumFractionDigits: 0,
                    }).format(movie.budget)
                    : "Not available"}
                </strong>
              </div>

              <div className="details-info-card">
                <span>Revenue</span>
                <strong>
                  {movie.revenue
                    ? new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      maximumFractionDigits: 0,
                    }).format(movie.revenue)
                    : "Not available"}
                </strong>
              </div>

              <div className="details-info-card">
                <span>Production Status</span>
                <strong>{movie.status || "Unknown"}</strong>
              </div>

              <div className="details-info-card">
                <span>Production Countries</span>
                <strong>
                  {movie.production_countries?.map((country) => country.name).join(", ") ||
                    "Not available"}
                </strong>
              </div>
            </div>
          </section>

          <section className="details-section">
            <p className="details-eyebrow">THE CREATORS</p>
            <h2>Director & Writers</h2>

            <div className="details-crew-grid">
              <div className="details-crew-card">
                <span className="details-crew-icon">🎬</span>
                <div>
                  <strong>{director?.name || "Not available"}</strong>
                  <p>Director</p>
                </div>
              </div>

              {writers?.length > 0 ? (
                [...new Map(writers.map((person) => [person.id, person])).values()]
                  .slice(0, 5)
                  .map((person) => (
                    <div className="details-crew-card" key={`${person.id}-${person.job}`}>
                      <span className="details-crew-icon">✍️</span>
                      <div>
                        <strong>{person.name}</strong>
                        <p>{person.job}</p>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="details-crew-card">
                  <span className="details-crew-icon">✍️</span>
                  <div>
                    <strong>Not available</strong>
                    <p>Writer</p>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="details-section">
            <p className="details-eyebrow">MEET THE TALENT</p>
            <h2>Cast & Characters</h2>
            <p className="details-section-description">
              Discover the actors behind the characters.
            </p>

            {cast.length > 0 ? (
              <div className="details-cast-grid">
                {cast.map((person) => (
                  <article className="details-cast-card" key={person.cast_id || person.credit_id}>
                    {person.profile_path ? (
                      <img
                        src={`${IMAGE_URL}${person.profile_path}`}
                        alt={person.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="details-actor-placeholder">
                        {person.name?.charAt(0) || "?"}
                      </div>
                    )}

                    <div className="details-cast-info">
                      <h3>{person.name}</h3>
                      <p>{person.character || "Character not listed"}</p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p>Cast information is not available.</p>
            )}
          </section>

          <section className="details-section">
            <p className="details-eyebrow">FROM THE STUDIO</p>
            <h2>Production Companies</h2>

            {movie.production_companies?.length > 0 ? (
              <div className="details-company-list">
                {movie.production_companies.map((company) => (
                  <span key={company.id}>{company.name}</span>
                ))}
              </div>
            ) : (
              <p>Production company information is not available.</p>
            )}
          </section>

          <section className="details-section">
            <p className="details-eyebrow">KEEP EXPLORING</p>
            <h2>Similar Movies</h2>

            {similarMovies.length > 0 ? (
              <div className="details-similar-grid">
                {similarMovies.slice(0, 6).map((similar) => (
                  <Link
                    to={`/movie/${similar.id}`}
                    className="details-similar-card"
                    key={similar.id}
                    onClick={() =>
                      window.scrollTo({ top: 0, behavior: "smooth" })
                    }
                  >
                    {similar.poster_path ? (
                      <img
                        src={`${IMAGE_URL}${similar.poster_path}`}
                        alt={`${similar.title} poster`}
                        loading="lazy"
                      />
                    ) : (
                      <div className="details-similar-placeholder">
                        No poster
                      </div>
                    )}

                    <div>
                      <h3>{similar.title}</h3>
                      <p>
                        ★{" "}
                        {typeof similar.vote_average === "number"
                          ? similar.vote_average.toFixed(1)
                          : "N/A"}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p>No similar movies are available.</p>
            )}
          </section>
        </main>
        <section className="details-section details-reviews-section">
          <p className="details-eyebrow">COMMUNITY OPINIONS</p>
          <h2>Ratings & Reviews</h2>
          <div className="community-rating">
            <span className="community-rating-star">★</span>
            <strong>{averageRating}/5</strong>
            <span className="community-rating-count">
              ({reviews.length} {reviews.length === 1 ? "review" : "reviews"})
            </span>
          </div>

          {currentUser ? (
            <form onSubmit={handleSubmitReview} className="review-form">
              <h3>Write Your Review</h3>

              <div className="review-star-selector">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={userRating >= star ? "review-star active" : "review-star"}
                    onClick={() => setUserRating(star)}
                  >
                    ★
                  </button>
                ))}
              </div>

              <textarea
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                placeholder="Share your thoughts about this movie..."
                rows="5"
                maxLength="1000"
              />

              <button type="submit" disabled={reviewLoading} className="review-submit-button">
                {reviewLoading ? "Submitting..." : "Submit Review"}
              </button>

              {reviewMessage && <p className="review-message">{reviewMessage}</p>}
            </form>
          ) : (
            <div className="login-review-message">
              <p>Please log in to write a review.</p>
            </div>
          )}

          <div className="reviews-list">
            <h3>Audience Reviews ({reviews.length})</h3>

            {reviews.length === 0 ? (
              <p className="no-reviews">No reviews yet. Be the first to review!</p>
            ) : (
              reviews.map((item) => (
                <article className="review-card" key={item.id}>
                  {editingReviewId === item.id ? (
                    <div className="review-edit-form">
                      <div className="review-star-selector">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={editRating >= star ? "review-star active" : "review-star"}
                            onClick={() => setEditRating(star)}
                          >
                            ★
                          </button>
                        ))}
                      </div>

                      <textarea
                        value={editReviewText}
                        onChange={(e) => setEditReviewText(e.target.value)}
                        rows="4"
                        maxLength="1000"
                      />

                      <button
                        type="button"
                        onClick={() => handleEditReview(item.id)}
                        className="review-submit-button"
                      >
                        Save Changes
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingReviewId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="review-card-header">
                        <strong>{item.username}</strong>
                        <span>{"★".repeat(item.rating)}{"☆".repeat(5 - item.rating)}</span>
                      </div>

                      <p>{item.review}</p>

                      <small>
                        {new Date(item.created_at).toLocaleDateString("en-IN")}
                      </small>

                      {currentUser?.id === item.user_id && (
                        <div className="review-actions">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(item.id);
                              setEditRating(item.rating);
                              setEditReviewText(item.review);
                            }}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteReview(item.id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))
            )}
          </div>
        </section>

        <footer className="details-footer">
          <Link to="/" className="details-logo">
            Cine<span>Sphere</span>
          </Link>
          <p>Discover your next favourite movie.</p>
          <p className="details-footer-credit">
            Movie data provided by TMDB.
          </p>
        </footer>
      </div>
    </>
  );
}

export default MovieDetails;


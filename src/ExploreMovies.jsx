import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./ExploreMovies.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

const CATEGORIES = [
  { name: "Sci-Fi", id: 878, emoji: "🚀" },
  { name: "Drama", id: 18, emoji: "🎭" },
  { name: "Action", id: 28, emoji: "💥" },
  { name: "Thriller", id: 53, emoji: "🔍" },
  { name: "Fantasy", id: 14, emoji: "🧙" },
  { name: "Romance", id: 10749, emoji: "❤️" },
  { name: "Comedy", id: 35, emoji: "😂" },
  { name: "Adventure", id: 12, emoji: "🌍" },
  { name: "Animation", id: 16, emoji: "🎨" },
  { name: "Horror", id: 27, emoji: "👻" },
  { name: "Crime", id: 80, emoji: "🕵️" },
];

function ExploreMovies() {
  const navigate = useNavigate();

  const [selectedGenre, setSelectedGenre] = useState(null);
  const [movieSections, setMovieSections] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCategories() {
      setLoading(true);

      try {
        const requests = CATEGORIES.map(async (category) => {
          const response = await fetch(
            `${API_URL}/discover/movie?api_key=${API_KEY}&with_genres=${category.id}&sort_by=popularity.desc`
          );

          if (!response.ok) {
            throw new Error("Unable to load movies.");
          }

          const data = await response.json();

          return {
            name: category.name,
            movies: data.results || [],
          };
        });

        const results = await Promise.all(requests);

        const popularResponse = await fetch(
          `${API_URL}/movie/popular?api_key=${API_KEY}`
        );

        const popularData = await popularResponse.json();

        const sections = {};

        results.forEach((item) => {
          sections[item.name] = item.movies;
        });

        sections.Popular = popularData.results || [];

        setMovieSections(sections);
      } catch (error) {
        console.error("Explore Movies error:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  function handleMovieClick(movie) {
    navigate(`/movie/${movie.id}`);
  }

  const visibleSections = selectedGenre
    ? [selectedGenre]
    : [...CATEGORIES.map((item) => item.name), "Popular"];

  return (
    <main className="explore-page">

      <nav className="explore-navbar">
        <Link to="/" className="explore-logo">
          🌌 CineSphere
        </Link>

        <div className="explore-nav-links">
          <Link to="/">Home</Link>
          <span className="active">Explore Movies</span>
          <Link to="/community">Community</Link>
        </div>

        <Link to="/" className="explore-home-button">
          ← Home
        </Link>
      </nav>

      <header className="explore-hero">
        <p>DISCOVER YOUR NEXT FAVOURITE</p>

        <h1>
          Explore <span>Movies</span>
        </h1>

        <p>
          Discover amazing movies from every genre.
          Your next cinematic adventure starts here.
        </p>
      </header>

      <section className="explore-genres">
        <h2>Explore by Genre</h2>

        <div className="explore-genre-list">
          <button
            className={!selectedGenre ? "active" : ""}
            onClick={() => setSelectedGenre(null)}
          >
            🎬 All Movies
          </button>

          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              className={
                selectedGenre === category.name ? "active" : ""
              }
              onClick={() => setSelectedGenre(category.name)}
            >
              {category.emoji} {category.name}
            </button>
          ))}

          <button
            className={selectedGenre === "Popular" ? "active" : ""}
            onClick={() => setSelectedGenre("Popular")}
          >
            ⭐ Popular
          </button>
        </div>
      </section>

      {loading ? (
        <p className="explore-loading">Loading amazing movies...</p>
      ) : (
        <section className="explore-movie-sections">

          {visibleSections.map((section) => (
            <div className="explore-category" key={section}>

              <div className="explore-category-heading">
                <h2>{section} Movies</h2>
                <span>Explore More →</span>
              </div>

              <div className="explore-movie-row">

                {(movieSections[section] || []).map((movie) => (
                  <article
                    className="explore-movie-card"
                    key={movie.id}
                    onClick={() => handleMovieClick(movie)}
                  >
                    <div className="explore-poster">

                      {movie.poster_path ? (
                        <img
                          src={`${IMAGE_URL}${movie.poster_path}`}
                          alt={movie.title}
                          loading="lazy"
                        />
                      ) : (
                        <div className="poster-placeholder">
                          🎬
                        </div>
                      )}

                      <span>
                        ⭐ {movie.vote_average?.toFixed(1)}
                      </span>
                    </div>

                    <h3>{movie.title}</h3>

                    <p>
                      {movie.release_date?.slice(0, 4) || "Unknown"}
                    </p>
                  </article>
                ))}

              </div>
            </div>
          ))}

        </section>
      )}

      <footer className="explore-footer">
        <h2>🌌 CineSphere</h2>
        <p>More Than Just Movies.</p>
        <span>Watch • Rate • Review • Explore</span>
      </footer>

    </main>
  );
}

export default ExploreMovies;
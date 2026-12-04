import { Link, useNavigate, useLocation } from "react-router-dom";
import Profile from "./Profile";
import { useEffect, useState } from "react";
import "./App.css";
import Auth from "./Auth";
import { UserRound } from "lucide-react";
import { supabase } from "./supabaseClient";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
console.log("TMDB API key loaded:", Boolean(API_KEY));
const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const GENRES = [
  { id: 878, name: "Sci-Fi", emoji: "🚀" },
  { id: 18, name: "Drama", emoji: "🎭" },
  { id: 28, name: "Action", emoji: "💥" },
  { id: 53, name: "Thriller", emoji: "🔪" },
  { id: 14, name: "Fantasy", emoji: "🧙" },
];
const HOME_SECTIONS = [
  { title: "Trending Movie", type: "trending" },
  { title: "Best of Hollywood Dubbed", type: "hollywood" },
  { title: "Best of Bollywood Movies", type: "bollywood" },
  { title: "Best of South Movie", type: "south" },
  { title: "Date Night Watchlist", type: "dateNight" },
  { title: "Movies Recommended for You", type: "recommended" },
  { title: "Top 10 Movie – Hindi", type: "topHindi" },
  { title: "2000s: Classic Drama", type: "classicDrama" },
  { title: "Popular Kid Movies", type: "kids" },
];

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [session, setSession] = useState(null);
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (location.state?.openProfile) {
      setShowProfile(true);
    }
  }, [location.state]);
  const [movies, setMovies] = useState([]);
  const [homeSections, setHomeSections] = useState([]);
  const [homeSectionsLoading, setHomeSectionsLoading] = useState(true);
  useEffect(() => {
    const fetchHomeSections = async () => {
      try {
        const requests = HOME_SECTIONS.map(async (section) => {
          let url = "";

          switch (section.type) {
            case "trending":
              url = `${API_URL}/trending/movie/week`;
              break;

            case "hollywood":
              url = `${API_URL}/discover/movie?with_original_language=en&sort_by=vote_average.desc&vote_count.gte=200`;
              break;

            case "bollywood":
              url = `${API_URL}/discover/movie?with_original_language=hi&sort_by=popularity.desc`;
              break;

            case "south":
              url = `${API_URL}/discover/movie?with_original_language=ta|te|ml|kn&sort_by=popularity.desc`;
              break;

            case "dateNight":
              url = `${API_URL}/discover/movie?with_genres=10749|35&sort_by=popularity.desc`;
              break;

            case "recommended":
              url = `${API_URL}/movie/popular`;
              break;

            case "topHindi":
              url = `${API_URL}/discover/movie?with_original_language=hi&sort_by=vote_average.desc&vote_count.gte=100`;
              break;

            case "classicDrama":
              url = `${API_URL}/discover/movie?with_genres=18&primary_release_date.gte=2000-01-01&primary_release_date.lte=2009-12-31&sort_by=vote_average.desc&vote_count.gte=100`;
              break;

            case "kids":
              url = `${API_URL}/discover/movie?with_genres=16|10751&sort_by=popularity.desc`;
              break;

            default:
              return { ...section, movies: [] };
          }

          const response = await fetch(
            `${url}${url.includes("?") ? "&" : "?"}api_key=${API_KEY}`
          );

          if (!response.ok) {
            throw new Error(`Failed to load ${section.title}`);
          }

          const data = await response.json();

          return {
            ...section,
            movies: section.type === "topHindi"
              ? (data.results || []).slice(0, 10)
              : (data.results || []),
          };
        });

        const results = await Promise.all(requests);
        setHomeSections(results);
      } catch (error) {
        console.error("Home sections error:", error);
      } finally {
        setHomeSectionsLoading(false);
      }
    };

    fetchHomeSections();
  }, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryAction, setRetryAction] = useState(null);
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistMessage, setWatchlistMessage] = useState("");
  useEffect(() => {
    async function fetchWatchlist() {
      if (!session) {
        setWatchlist([]);
        return;
      }

      const { data, error } = await supabase
        .from("watchlist")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to load watchlist:", error.message);
        return;
      }

      setWatchlist(data || []);
    }

    fetchWatchlist();
  }, [session]);
  const [selectedGenre, setSelectedGenre] = useState("");
  useEffect(() => {
    async function fetchMovies() {
      try {
        setLoading(true);
        setError("");


        const response = await fetch(
          `${API_URL}/movie/popular?api_key=${API_KEY}&language=en-US&page=1`
        );

        if (!response.ok) {
          throw new Error(
            `Unable to fetch movies. HTTP status: ${response.status}`
          );
        }

        const data = await response.json();
        setMovies(data.results || []);
        setRetryAction(null);
      } catch (err) {
        setError(
          "Unable to load movies. Please check your internet connection and try again."
        );

        setRetryAction(() => fetchMovies);
      } finally {
        setLoading(false);
      }
    }

    fetchMovies();


  }, []);
  async function handleAddToWatchlist(movie) {
    if (!session) {
      setWatchlistMessage("Please log in to add movies to your watchlist.");
      setShowAuth(true);
      return;
    }

    const alreadyAdded = watchlist.some(
      (item) => item.movie_id === movie.id
    );

    if (alreadyAdded) {
      setWatchlistMessage("This movie is already in your watchlist.");
      return;
    }

    const { data, error } = await supabase
      .from("watchlist")
      .insert({
        user_id: session.user.id,
        movie_id: movie.id,
        movie_title: movie.title,
        poster_path: movie.poster_path,
        release_date: movie.release_date,
        vote_average: movie.vote_average,
      })
      .select()
      .single();

    if (error) {
      console.error("Failed to add movie:", error.message);
      setWatchlistMessage("Could not add this movie. Please try again.");
      return;
    }

    setWatchlist((previous) => [data, ...previous]);
    setWatchlistMessage(`${movie.title} added to your watchlist!`);
  }
  function handleMovieClick(movie) {
    console.log("NEW CLICK HANDLER:", movie.id);
    navigate(`/movie/${movie.id}`);
  }
  async function handleGenreClick(genre) {
    setSelectedGenre(genre.name);
    setSearch("");
    setLoading(true);
    setError("");

    async function fetchGenreMovies() {
      const response = await fetch(
        `${API_URL}/discover/movie?api_key=${API_KEY}&with_genres=${genre.id}&language=en-US&page=1`
      );

      ```
if (!response.ok) {
  throw new Error("Unable to load movies for this genre.");
}

const data = await response.json();
setMovies(data.results || []);
setRetryAction(null);
```

    }

    try {
      await fetchGenreMovies();
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setRetryAction(() => async () => {
        setLoading(true);
        setError("");


        try {
          await fetchGenreMovies();
        } catch (retryErr) {
          setError(retryErr.message || "Something went wrong.");
          setRetryAction(() => async () => {
            await handleGenreClick(genre);
          });
        } finally {
          setLoading(false);
        }
      });


    } finally {
      setLoading(false);
    }
  }


  async function handleSearch(event) {
    const value = event.target.value;
    setSearch(value);


    if (!value.trim()) {
      try {
        const response = await fetch(
          `${API_URL}/movie/popular?api_key=${API_KEY}&language=en-US&page=1`
        );

        if (!response.ok) {
          throw new Error("Could not reload popular movies.");
        }

        const data = await response.json();
        setMovies(data.results || []);
      } catch {
        setError("Could not reload popular movies.");
      }

      return;
    }

    try {
      setError("");

      const response = await fetch(
        `${API_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(value)}&language=en-US&page=1`
      );

      if (!response.ok) {
        throw new Error("Movie search failed.");
      }

      const data = await response.json();
      setMovies(data.results || []);
    } catch {
      setError("Unable to search movies. Please try again.");
    }


  }
  return (
    <>


      {showAuth && (
        <Auth onClose={() => setShowAuth(false)} />
      )}
      <div className="app"> <header className="navbar"> <a className="logo" href="#home">
        🎬 CineSphere </a>


        <nav>
          <a
            href="#home"
            onClick={() => setShowProfile(false)}

          >

            Home </a>

         <Link to="/explore">Movies</Link>
          <Link to="/community">Community</Link>
          <button
            type="button"
            onClick={() =>
              document.getElementById("watchlist")?.scrollIntoView({
                behavior: "smooth",
              })
            }
          >
            Watchlist
          </button>
          <button
            type="button"
            onClick={() => setShowProfile(true)}
          >
            Profile
          </button>
        </nav>

        {session ? (
          <div className="user-menu">
            <span className="user-email">
              <UserRound size={18} />
              {session.user.email}
            </span>



            <button
              className="login-button"
              onClick={async () => {
                const { error } = await supabase.auth.signOut();

                if (error) {
                  console.error("Logout failed:", error.message);
                }
              }}
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            className="login-button"
            onClick={() => setShowAuth(true)}
          >
            <UserRound size={18} />
            Login / Signup
          </button>
        )}
      </header>
        {showProfile ? (
          session ? (
            <Profile
              user={session.user}
              watchlist={watchlist}
              onClose={() => setShowProfile(false)}
              onLogout={async () => {
                const { error } = await supabase.auth.signOut();

                if (error) {
                  console.error("Logout failed:", error.message);
                  return;
                }

                setShowProfile(false);
              }}
            />
          ) : (
            <div className="profile-login-message">
              <h2>Please log in to view your profile</h2>
              <p>Sign in to access your personal CineSphere account.</p>

              <button
                type="button"
                className="genre-button"
                onClick={() => setShowProfile(false)}

              >

                ```
                ← Back to Home
                ```

              </button>
            </div>

          )
        ) : (
          <>


            <main id="home">
              <section className="hero">
                <div className="hero-content">
                  <h1>
                    Welcome to
                    <br />
                    <span>CineSphere</span>
                  </h1>

                  <h2 className="hero-tagline">
                    Watch <span>•</span> Rate <span>•</span> Review <span>•</span> Connect
                  </h2>

                  <p className="hero-text">
                    Your ultimate movie destination
                  </p>

                  <Link to="/explore" className="explore-button">
                    🎬 Explore Movies →
                  </Link>
                </div>
              </section>

              {/* HOME MOVIE SEARCH */}
              <section className="home-search-section">
                <div className="home-search-box">
                  <input
                    type="text"
                    placeholder="Search movies..."
                    value={search}
                    onChange={handleSearch}
                    aria-label="Search movies"
                  />
                </div>
              </section>

              <section className="home-collections">
                {search.trim() ? (
                  <>
                    <div className="section-heading">
                      <h2>Search Results</h2>
                    </div>

                    {movies.length === 0 ? (
                      <p className="empty-message">
                        No movies found. Try another movie name.
                      </p>
                    ) : (
                      <div className="home-movie-carousel">
                        {movies.map((movie) => (
                          <article
                            className="home-movie-card"
                            key={movie.id}
                            onClick={() => handleMovieClick(movie)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                handleMovieClick(movie);
                              }
                            }}
                          >
                            {movie.poster_path ? (
                              <img
                                src={`${IMAGE_URL}${movie.poster_path}`}
                                alt={`${movie.title} poster`}
                                loading="lazy"
                              />
                            ) : (
                              <div className="home-poster-placeholder">🎬</div>
                            )}

                            <div className="home-movie-info">
                              <h3>{movie.title}</h3>
                              <p>
                                ⭐ {movie.vote_average?.toFixed(1) || "N/A"}
                              </p>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </>
                ) : homeSectionsLoading ? (
                  <p className="empty-message">Loading movie collections...</p>
                ) : (
                  homeSections.map((section) => (
                    <div className="home-collection-row" key={section.type}>
                      <div className="section-heading">
                        <h2>{section.title}</h2>
                      </div>

                      <div className="home-movie-carousel">
                        {section.movies.map((movie) => (
                          <article
                            className="home-movie-card"
                            key={movie.id}
                            onClick={() => handleMovieClick(movie)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                handleMovieClick(movie);
                              }
                            }}
                          >
                            {movie.poster_path ? (
                              <img
                                src={`${IMAGE_URL}${movie.poster_path}`}
                                alt={`${movie.title} poster`}
                                loading="lazy"
                              />
                            ) : (
                              <div className="home-poster-placeholder">🎬</div>
                            )}

                            <div className="home-movie-info">
                              <h3>{movie.title}</h3>
                              <p>
                                ⭐ {movie.vote_average?.toFixed(1) || "N/A"}
                              </p>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </section>



            </main>
            <section className="movies-section" id="watchlist">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">YOUR PERSONAL COLLECTION</p>
                  <h2>My Watchlist</h2>
                </div>
              </div>

              {watchlistMessage && (
                <p className="empty-message">{watchlistMessage}</p>
              )}

              {!session ? (
                <p className="empty-message">
                  Please log in to view your watchlist.
                </p>
              ) : watchlist.length === 0 ? (
                <p className="empty-message">
                  Your watchlist is empty. Add some movies to get started!
                </p>
              ) : (
                <div className="movie-grid">
                  {watchlist.map((movie) => (
                    <article className="movie-card" key={movie.id}>
                      <div className="movie-poster">
                        {movie.poster_path ? (
                          <img
                            src={`${IMAGE_URL}${movie.poster_path}`}
                            alt={`${movie.movie_title} poster`}
                            loading="lazy"
                          />
                        ) : (
                          <span>🎬</span>
                        )}

                        <span className="rating">
                          ⭐{" "}
                          {typeof movie.vote_average === "number"
                            ? movie.vote_average.toFixed(1)
                            : "N/A"}
                        </span>
                      </div>

                      <div className="movie-info">
                        <h3>{movie.movie_title}</h3>
                        <p>
                          {movie.release_date
                            ? movie.release_date.slice(0, 4)
                            : "Release date unknown"}
                        </p>

                        <button
                          className="watchlist-button"
                          onClick={async () => {
                            const { error } = await supabase
                              .from("watchlist")
                              .delete()
                              .eq("id", movie.id);

                            if (error) {
                              setWatchlistMessage("Could not remove this movie.");
                              return;
                            }

                            setWatchlist((previous) =>
                              previous.filter((item) => item.id !== movie.id)
                            );

                            setWatchlistMessage(
                              `${movie.movie_title} removed from your watchlist.`
                            );
                          }}
                        >
                          − Remove from Watchlist
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <footer>
          <a className="logo" href="#home">
            🎬 CineSphere
          </a>
          <p>Your next favourite movie is waiting.</p>
          <p>© 2026 CineSphere · Built for movie lovers.</p>
          <p>
            Movie data and images provided by TMDB. This product uses the TMDB API
            but is not endorsed or certified by TMDB.
          </p>
        </footer>
      </div>
    </>

  );
}

export default App;



import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import "./Community.css";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

function Community() {
  const navigate = useNavigate();
  const [content, setContent] = useState("");
  const [showReviewsPage, setShowReviewsPage] = useState(false);
  const [posts, setPosts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [likes, setLikes] = useState([]);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState("");
  // Reviews Dashboard States
  const [myReviews, setMyReviews] = useState([]);
  const [audienceReviews, setAudienceReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewPosters, setReviewPosters] = useState({});
  // Edit Review States
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(0);
  const [editReviewText, setEditReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  async function handleDeletePost(postId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) return;

    if (!currentUser) {
      setMessage("Please login to delete this post.");
      return;
    }

    const { data, error } = await supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("user_id", currentUser.id)
      .select("id");

    if (error) {
      setMessage("Delete failed: " + error.message);
    } else if (!data || data.length === 0) {
      setMessage(
        "Post was not deleted. Please check Supabase DELETE permissions."
      );
    } else {
      setMessage("Post deleted successfully!");
      await fetchPosts();
    }
  }
  // Start editing a post
  function handleEditPost(post) {
    setEditingPostId(post.id);
    setEditContent(post.content);
    setMessage("");
  }
  // Save updated post
  async function handleUpdatePost() {
    if (!editContent.trim()) {
      setMessage("Post cannot be empty.");
      return;
    }

    if (!currentUser) {
      setMessage("Please login to edit this post.");
      return;
    }

    const { data, error } = await supabase
      .from("posts")
      .update({
        content: editContent.trim(),
      })
      .eq("id", editingPostId)
      .eq("user_id", currentUser.id)
      .select("id");

    if (error) {
      setMessage("Update failed: " + error.message);
    } else if (!data || data.length === 0) {
      setMessage("Post could not be updated.");
    } else {
      setMessage("Post updated successfully!");
      setEditingPostId(null);
      setEditContent("");
      await fetchPosts();
    }
  }
  // Like or Unlike a post
  async function handleLikePost(postId) {
    if (!currentUser) {
      setMessage("Please login to like posts.");
      return;
    }

    const existingLike = likes.find(
      (like) =>
        like.post_id === postId &&
        like.user_id === currentUser.id
    );

    if (existingLike) {
      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", currentUser.id);

      if (error) {
        setMessage(error.message);
      } else {
        await fetchLikes();
      }
    } else {
      const { error } = await supabase
        .from("post_likes")
        .insert({
          post_id: postId,
          user_id: currentUser.id,
        });

      if (error) {
        setMessage(error.message);
      } else {
        await fetchLikes();
      }
    }
  }
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [message, setMessage] = useState("");

  async function fetchPosts() {
    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setPosts(data || []);
    }

    setLoading(false);
  }
  // Fetch all post likes
  async function fetchLikes() {
    const { data, error } = await supabase
      .from("post_likes")
      .select("*");

    if (error) {
      console.error("Error fetching likes:", error.message);
    } else {
      setLikes(data || []);
    }
  }
  // Fetch My Reviews and Audience Reviews
  async function fetchAllReviews() {
    setReviewsLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      setMyReviews([]);
      setAudienceReviews([]);
      setReviewsLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reviews:", error.message);
      setReviewsLoading(false);
      return;
    }

    const allReviews = data || [];

    setMyReviews(
      allReviews.filter((review) => review.user_id === user.id)
    );

    setAudienceReviews(
      allReviews.filter((review) => review.user_id !== user.id)
    );

    setReviewsLoading(false);
  }
  // Start editing a review
  function handleEditReview(review) {
    setEditingReviewId(review.id);
    setEditRating(Number(review.rating));
    setEditReviewText(review.review);
    setReviewMessage("");
  }

  // Save updated review
  async function handleUpdateReview() {
    if (editRating === 0) {
      setReviewMessage("Please select a star rating.");
      return;
    }

    if (!editReviewText.trim()) {
      setReviewMessage("Please write a review.");
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      setReviewMessage("Please login to edit your review.");
      return;
    }

    const { error } = await supabase
      .from("reviews")
      .update({
        rating: editRating,
        review: editReviewText.trim(),
      })
      .eq("id", editingReviewId)
      .eq("user_id", user.id);

    if (error) {
      setReviewMessage("Update failed: " + error.message);
      return;
    }

    setEditingReviewId(null);
    setEditRating(0);
    setEditReviewText("");
    setReviewMessage("Review updated successfully!");

    await fetchAllReviews();
  }
  // Delete a review
  async function handleDeleteReview(reviewId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmed) return;

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
      setReviewMessage("Please login to delete your review.");
      return;
    }

    const { error } = await supabase
      .from("reviews")
      .delete()
      .eq("id", reviewId)
      .eq("user_id", user.id);

    if (error) {
      setReviewMessage("Delete failed: " + error.message);
      return;
    }

    setReviewMessage("Review deleted successfully!");

    await fetchAllReviews();
  }

  useEffect(() => {
    // Fetch existing posts
    fetchPosts();
    fetchLikes();

    // Get logged-in user
    async function getCurrentUser() {
      const { data } = await supabase.auth.getUser();
      setCurrentUser(data?.user || null);
    }

    getCurrentUser();

    // Subscribe to Supabase Realtime
    const channel = supabase
      .channel("community-posts")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "posts",
        },
        (payload) => {
          console.log("Realtime update:", payload);

          // Refresh community feed automatically
          fetchPosts();
        }
      )
      .subscribe((status) => {
        console.log("Realtime status:", status);
      });

    // Cleanup subscription
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  // Fetch reviews when Reviews Dashboard opens
  useEffect(() => {
    if (showReviewsPage) {
      fetchAllReviews();
    }
  }, [showReviewsPage]);
  // Fetch movie posters for reviews
  useEffect(() => {
    async function fetchReviewPosters() {
      const allReviews = [...myReviews, ...audienceReviews];

      const movieIds = [
        ...new Set(allReviews.map((review) => review.movie_id))
      ];

      if (!movieIds.length || !API_KEY) return;

      const posterMap = {};

      await Promise.all(
        movieIds.map(async (movieId) => {
          try {
            const response = await fetch(
              `https://api.themoviedb.org/3/movie/${movieId}?api_key=${API_KEY}`
            );

            if (!response.ok) return;

            const movie = await response.json();
            posterMap[movieId] = movie.poster_path;
          } catch (error) {
            console.error("Poster fetch error:", error);
          }
        })
      );

      setReviewPosters(posterMap);
    }

    fetchReviewPosters();
  }, [myReviews, audienceReviews]);

  async function handlePost() {
    if (!content.trim()) {
      setMessage("Please write something before posting.");
      return;
    }

    setPosting(true);
    setMessage("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    const user = userData?.user;

    if (userError || !user) {
      setMessage("Please login to publish a post.");
      setPosting(false);
      return;
    }

    const username =
      user.user_metadata?.username ||
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Movie Lover";

    const { error } = await supabase.from("posts").insert([
      {
        user_id: user.id,
        username: username,
        content: content.trim(),
      },
    ]);

    if (error) {
      setMessage(error.message);
    } else {
      setContent("");
      setMessage("Post published successfully!");
      await fetchPosts();
    }

    setPosting(false);
  }
  if (showReviewsPage) {
    const renderReviewCard = (review) => (
      <article className="review-dashboard-card" key={review.id}>
        <div className="review-dashboard-poster">
          {reviewPosters[review.movie_id] ? (
            <img
              src={`${IMAGE_URL}${reviewPosters[review.movie_id]}`}
              alt={review.movie_title}
            />
          ) : (
            <div className="review-poster-placeholder">🎬</div>
          )}
        </div>

        <div className="review-dashboard-info">
          <h3>{review.movie_title}</h3>

          {editingReviewId === review.id ? (
            <div className="review-edit-form">
              <div className="review-edit-stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEditRating(star)}
                  >
                    {star <= editRating ? "★" : "☆"}
                  </button>
                ))}
              </div>

              <textarea
                value={editReviewText}
                onChange={(e) => setEditReviewText(e.target.value)}
                placeholder="Edit your review..."
                rows={3}
              />

              <div className="review-edit-actions">
                <button type="button" onClick={handleUpdateReview}>
                  💾 Save Changes
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingReviewId(null);
                    setEditRating(0);
                    setEditReviewText("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="review-dashboard-stars">
                {"★".repeat(Number(review.rating))}
                {"☆".repeat(5 - Number(review.rating))}
                <span>{review.rating}/5</span>
              </div>

              <p>{review.review}</p>

              <div className="review-dashboard-meta">
                <span>👤 {review.username || "Movie Lover"}</span>
                <span>
                  📅 {new Date(review.created_at).toLocaleDateString()}
                </span>
              </div>

              {currentUser?.id === review.user_id && (
                <div className="review-management-actions">
                  <button
                    type="button"
                    onClick={() => handleEditReview(review)}
                  >
                    ✏️ Edit
                  </button>

                  <button
                    type="button"
                    className="review-delete-btn"
                    onClick={() => handleDeleteReview(review.id)}
                  >
                    <span className="delete-icon">✖</span> Delete
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </article>
    );
    return (
      <main className="community-page">
        <nav className="community-nav">
          <Link to="/" className="community-logo">
            🌌 CineSphere
          </Link>

          <button
            type="button"
            className="community-back"
            onClick={() => setShowReviewsPage(false)}
          >
            ← Back to Community
          </button>
        </nav>

        <header className="community-header">
          <p className="community-eyebrow">
            WATCH • RATE • REVIEW • CONNECT
          </p>

          <h1>
            Reviews <span>Dashboard</span>
          </h1>

          <p className="community-description">
            Manage your movie reviews and explore audience opinions.
          </p>
        </header>

        {reviewMessage && (
          <p className="community-message">{reviewMessage}</p>
        )}

        {reviewsLoading ? (
          <div className="community-empty">Loading reviews...</div>
        ) : (
          <section className="reviews-dashboard-grid">

            <div className="reviews-dashboard-panel">
              <h2>⭐ My Reviews</h2>
              <p className="reviews-panel-description">
                Your movie ratings and reviews.
              </p>

              {myReviews.length === 0 ? (
                <p className="community-empty">
                  You haven't written any reviews yet.
                </p>
              ) : (
                myReviews.map(renderReviewCard)
              )}
            </div>

            <div className="reviews-dashboard-panel">
              <h2>🌎 Audience Reviews</h2>
              <p className="reviews-panel-description">
                Reviews shared by other movie lovers.
              </p>

              {audienceReviews.length === 0 ? (
                <p className="community-empty">
                  No audience reviews available yet.
                </p>
              ) : (
                audienceReviews.map(renderReviewCard)
              )}
            </div>

          </section>
        )}
      </main>
    );
  }

  return (
    <main className="community-page">

      <nav className="community-nav">
        <Link to="/" className="community-logo">
          🌌 CineSphere
        </Link>

        <Link to="/" className="community-back">
          ← Back to Home
        </Link>
      </nav>

      <header className="community-header">

        <p className="community-eyebrow">
          WATCH • RATE • REVIEW • CONNECT
        </p>

        <h1>
          Movie <span>Community</span>
        </h1>

        <p className="community-description">
          Share your opinions. Discuss your favourite movies.
          Connect with movie lovers around the world.
        </p>

        <div className="community-header-badge">
          ✨ YOUR VOICE MATTERS!
        </div>

      </header>


      <section className="community-features">

        <div className="community-feature-card">
          <span>✦</span>
          <h3>Share Opinions</h3>
          <p>Express your thoughts about movies.</p>
        </div>

        <div className="community-feature-card">
          <span>💬</span>
          <h3>Discussions</h3>
          <p>Connect with other movie lovers.</p>
        </div>

        <div className="community-feature-card">
          <span>🌎</span>
          <h3>Community</h3>
          <p>Discover different movie perspectives.</p>
        </div>

        <div className="community-feature-card">
          <span>⚡</span>
          <h3>Live Updates</h3>
          <p>Stay connected with discussions.</p>
        </div>

      </section>

      <section className="community-main">

        {/* LEFT COLUMN */}
        <div className="community-left-column">

          <div className="community-create">

            <div className="community-section-heading">
              <span>✍️</span>
              <div>
                <h2>Create Discussion</h2>
                <p>Share what's on your mind.</p>
              </div>
            </div>

            <textarea
              placeholder="What do you think about your favourite movie? Start a discussion..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={5}
            />

            <div className="community-create-footer">
              <span>{content.length} characters</span>

              <button
                type="button"
                onClick={handlePost}
                disabled={posting}
              >
                {posting ? "Publishing..." : "➤ Publish Post"}
              </button>
            </div>

            {message && (
              <p className="community-message">{message}</p>
            )}

          </div>

          {/* REVIEWS BUTTON */}
          <div className="community-reviews-button-wrapper">
            <button
              type="button"
              className="community-main-reviews-btn"
              onClick={() => setShowReviewsPage(true)}
            >
              ⭐ My & Audience Reviews
              <span>Explore your reviews and community ratings →</span>
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN */}
        <div className="community-feed">

          <div className="community-feed-heading">
            <div>
              <h2>🌎 Community Feed</h2>
              <p>Explore what movie lovers are discussing.</p>
            </div>

            <span className="community-post-count">
              {posts.length} Posts
            </span>
          </div>

          {loading ? (
            <div className="community-empty">
              Loading discussions...
            </div>
          ) : posts.length === 0 ? (
            <div className="community-empty">
              <span>🎬</span>
              <h3>No discussions yet!</h3>
              <p>Be the first to start a conversation.</p>
            </div>
          ) : (

            posts.map((post) => (

              <article className="community-post" key={post.id}>

                <div className="community-post-top">

                  <div className="community-avatar">
                    {post.username?.charAt(0).toUpperCase() || "M"}
                  </div>

                  <div className="community-user-info">
                    <h3>{post.username || "Movie Lover"}</h3>

                    <small>
                      {new Date(post.created_at).toLocaleString()}
                    </small>
                  </div>

                  <span className="community-post-icon">🎬</span>

                </div>

                <div className="community-post-content">
                  {editingPostId === post.id ? (
                    <div className="community-edit-box">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={4}
                        placeholder="Edit your discussion..."
                      />

                      <div className="community-edit-actions">
                        <button
                          onClick={handleUpdatePost}
                          type="button"
                        >
                          💾 Save Changes
                        </button>

                        <button
                          onClick={() => {
                            setEditingPostId(null);
                            setEditContent("");
                          }}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p>{post.content}</p>
                  )}
                </div>

                <div className="community-post-footer">
                  <button
                    type="button"
                    className="community-like-btn"
                    onClick={() => handleLikePost(post.id)}
                  >
                    {likes.some(
                      (like) =>
                        like.post_id === post.id &&
                        like.user_id === currentUser?.id
                    )
                      ? "❤️ Liked"
                      : "🤍 Like"}

                    {" "}
                    ({likes.filter(
                      (like) => like.post_id === post.id
                    ).length})
                  </button>
                  <span>💙 CineSphere Community</span>

                  <div>
                    <span>✦ Movie Discussion</span>

                    {currentUser?.id === post.user_id && (
                      <>
                        <button
                          className="community-edit-btn"
                          onClick={() => handleEditPost(post)}
                          type="button"
                        >
                          ✏️ Edit
                        </button>

                        <button
                          className="community-delete-btn"
                          onClick={() => handleDeletePost(post.id)}
                          type="button"
                        >
                          🗑 Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>

              </article>

            ))

          )}

        </div>

      </section>

      <footer className="community-footer">
        <h2>🌌 CineSphere</h2>
        <p>More Than Just Movies.</p>
        <span>Watch • Rate • Review • Explore</span>
      </footer>

    </main>
  );
}

export default Community;
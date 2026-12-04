import { useState } from "react";
import {
  UserRound,
  Mail,
  Pencil,
  Save,
  X,
  LogOut,
  ShieldCheck,
  CalendarDays,
  Clock3,
  Film,
  Bell,
  LockKeyhole,
  Eye,
  Headphones,
  Bookmark,
  Settings,
  Clapperboard,
  CircleHelp,
  CheckCircle2,
} from "lucide-react";

import { supabase } from "./supabaseClient";
import "./Profile.css";

const IMAGE_URL = "https://image.tmdb.org/t/p/w500";

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Not available";

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Profile({
  user,
  onClose,
  onLogout,
  watchlist = [],
}) {
  const [name, setName] = useState(
    user?.user_metadata?.full_name || ""
  );

  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const email = user?.email || "";
  const provider =
    user?.app_metadata?.provider || "email";

  const initials = name.trim()
    ? name.trim().charAt(0).toUpperCase()
    : email.charAt(0).toUpperCase() || "U";

  async function saveProfile(event) {
    event.preventDefault();
    setMessage("");

    if (!name.trim()) {
      setMessage("Please enter your name.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: name.trim(),
      },
    });

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Profile updated successfully!");
    setEditing(false);
  }

  return (
    <main className="profile-page">
      <div className="profile-dashboard">

        {/* Profile banner */}
        <section className="profile-banner">
          <div className="profile-banner-art" aria-hidden="true">
            <Film size={120} strokeWidth={0.8} />
            <span className="banner-art-text">
              Movies Make Life Better
            </span>
          </div>

          <div className="profile-banner-content">
            <div className="profile-avatar">
              {initials}
              <span className="avatar-online-dot" />
            </div>

            <div className="profile-banner-info">
              <p className="profile-eyebrow">
                YOUR CINESPERE ACCOUNT
              </p>

              <h1>{name.trim() || "Movie Lover"}</h1>

              <p className="profile-banner-email">
                <Mail size={14} />
                {email || "No email available"}
              </p>

              <span className="movie-lover-badge">
                <Clapperboard size={14} />
                Movie Lover
              </span>
            </div>
          </div>

          <button
            type="button"
            className="profile-close-button"
            onClick={onClose}
          >
            <X size={15} />
            Close
          </button>
        </section>

        {/* Main information columns */}
        <div className="profile-information-grid">

          {/* Personal information */}
          <section className="profile-panel">
            <div className="profile-panel-heading">
              <div className="profile-heading-icon">
                <UserRound size={19} />
              </div>

              <div>
                <h2>Personal Information</h2>
                <p>Update your profile details</p>
              </div>
            </div>

            <form onSubmit={saveProfile}>
              <label className="profile-field">
                <span>Display Name</span>

                <div className="profile-input-wrap">
                  <UserRound size={16} />

                  <input
                    type="text"
                    value={name}
                    onChange={(event) =>
                      setName(event.target.value)
                    }
                    placeholder="Enter your name"
                    maxLength={80}
                    disabled={!editing}
                  />
                </div>
              </label>

              <label className="profile-field">
                <span>Email Address</span>

                <div className="profile-input-wrap">
                  <Mail size={16} />

                  <input
                    type="email"
                    value={email}
                    readOnly
                    aria-label="Email address"
                  />

                  <ShieldCheck
                    size={15}
                    className="profile-verified-icon"
                  />
                </div>
              </label>

              {message && (
                <p
                  className={`profile-message ${
                    message.includes("successfully")
                      ? "success"
                      : ""
                  }`}
                  role="status"
                >
                  {message}
                </p>
              )}

              <div className="profile-form-actions">
                {editing ? (
                  <>
                    <button
                      type="submit"
                      className="profile-primary-button"
                      disabled={loading}
                    >
                      <Save size={15} />
                      {loading ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      className="profile-outline-button"
                      onClick={() => {
                        setName(
                          user?.user_metadata?.full_name || ""
                        );
                        setEditing(false);
                        setMessage("");
                      }}
                    >
                      <X size={15} />
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="profile-primary-button"
                    onClick={() => {
                      setMessage("");
                      setEditing(true);
                    }}
                  >
                    <Pencil size={15} />
                    Edit Profile
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Account details */}
          <section className="profile-panel">
            <div className="profile-panel-heading">
              <div className="profile-heading-icon purple">
                <ShieldCheck size={19} />
              </div>

              <div>
                <h2>Account Details</h2>
                <p>Your account information</p>
              </div>
            </div>

            <div className="account-details-list">
              <div className="account-detail-row">
                <span>User ID</span>

                <strong
                  className="account-user-id"
                  title={user?.id || ""}
                >
                  {user?.id
                    ? `${user.id.slice(0, 8)}...`
                    : "Not available"}
                </strong>
              </div>

              <div className="account-detail-row">
                <span>Email</span>
                <strong>{email || "Not available"}</strong>
              </div>

              <div className="account-detail-row">
                <span>Provider</span>
                <strong className="provider-value">
                  {provider}
                </strong>
              </div>

              <div className="account-detail-row">
                <span>Created At</span>

                <strong>
                  <CalendarDays size={13} />
                  {formatDate(user?.created_at)}
                </strong>
              </div>

              <div className="account-detail-row">
                <span>Last Sign In</span>

                <strong>
                  <Clock3 size={13} />
                  {formatDate(user?.last_sign_in_at)}
                </strong>
              </div>
            </div>
          </section>
        </div>

        {/* Watchlist */}
        <section className="profile-panel profile-watchlist-panel">
          <div className="profile-section-heading">
            <div className="profile-panel-heading">
              <div className="profile-heading-icon">
                <Bookmark size={19} />
              </div>

              <div>
                <h2>My Watchlist</h2>
                <p>Your saved movies and shows</p>
              </div>
            </div>

            <span className="watchlist-count">
              {watchlist.length} saved
            </span>
          </div>

          {watchlist.length === 0 ? (
            <div className="profile-empty-watchlist">
              <Film size={30} />
              <h3>Your watchlist is waiting</h3>
              <p>
                Add movies from Explore Movies to see them here.
              </p>
            </div>
          ) : (
            <div className="profile-movie-grid">
              {watchlist.map((movie) => {
                const movieTitle =
                  movie.movie_title || movie.title || "Untitled";

                const posterPath = movie.poster_path;

                return (
                  <article
                    className="profile-movie-card"
                    key={movie.id ?? movie.movie_id ?? movieTitle}
                  >
                    <div className="profile-movie-poster">
                      {posterPath ? (
                        <img
                          src={`${IMAGE_URL}${posterPath}`}
                          alt={`${movieTitle} poster`}
                          loading="lazy"
                        />
                      ) : (
                        <div className="profile-poster-placeholder">
                          <Film size={30} />
                        </div>
                      )}
                    </div>

                    <h3 title={movieTitle}>{movieTitle}</h3>

                    <p>
                      ⭐{" "}
                      {typeof movie.vote_average === "number"
                        ? movie.vote_average.toFixed(1)
                        : "Not rated"}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Account settings */}
        <section className="profile-panel profile-settings-panel">
          <div className="profile-panel-heading">
            <div className="profile-heading-icon purple">
              <Settings size={19} />
            </div>

            <div>
              <h2>Account Settings</h2>
              <p>Manage your account and preferences</p>
            </div>
          </div>

          <div className="profile-settings-grid">
            <div className="profile-setting-item">
              <span className="setting-icon">
                <LockKeyhole size={17} />
              </span>

              <div>
                <h3>Account Security</h3>
                <p>Manage your account access</p>
              </div>
            </div>

            <div className="profile-setting-item">
              <span className="setting-icon">
                <Bell size={17} />
              </span>

              <div>
                <h3>Notifications</h3>
                <p>Notification preferences</p>
              </div>
            </div>

            <div className="profile-setting-item">
              <span className="setting-icon">
                <Eye size={17} />
              </span>

              <div>
                <h3>Privacy</h3>
                <p>Your account privacy</p>
              </div>
            </div>

            <div className="profile-setting-item">
              <span className="setting-icon">
                <Headphones size={17} />
              </span>

              <div>
                <h3>Help & Support</h3>
                <p>Get help with CineSphere</p>
              </div>
            </div>
          </div>

          <div className="profile-logout-area">
            <div>
              <h3>Logout</h3>
              <p>Sign out of your CineSphere account.</p>
            </div>

            <button
              type="button"
              className="profile-logout-button"
              onClick={onLogout}
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>
        </section>

        <footer className="profile-dashboard-footer">
          <span>
            <CheckCircle2 size={13} />
            Your account information
          </span>

          <span>CineSphere · Made for movie lovers</span>
        </footer>

      </div>
    </main>
  );
}
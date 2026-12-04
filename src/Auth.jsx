
import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Film,
  LockKeyhole,
  Mail,
  UserRound,
  Zap,
} from "lucide-react";
import { supabase } from "./supabaseClient";

function Auth({ onClose, onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [isResetPassword, setIsResetPassword] = useState(false);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      console.log("Supabase auth event:", event);
      if (event === "PASSWORD_RECOVERY") {
        setIsResetPassword(true);
        setIsForgotPassword(false);
        setError("");
      }
    });

    return () => subscription.unsubscribe();
  }, []);


  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (isSignup && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
            },
          },
        });


        if (error) throw error;

        setError(
          data.user && !data.session
            ? "Account created! Check your email to confirm your account."
            : "Account created successfully!"
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;

        onClose();
      }


    } catch (error) {
      setError(error.message || "Something went wrong. Please try again.");
    }
  }
  async function handleUpdatePassword(event) {
    event.preventDefault();
    setError("");

    if (!password || !confirmPassword) {
      setError("Please fill in both password fields.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) throw error;

      setIsResetPassword(false);
      setIsForgotPassword(false);
      setIsSignup(false);
      setPassword("");
      setConfirmPassword("");
      setError("Password updated successfully! You can now sign in.");
    } catch (error) {
      setError(error.message || "Unable to update your password.");
    }
  }
  async function handleForgotPassword(event) {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: window.location.origin,
        }
      );

      if (error) throw error;

      setError("If an account exists for this email, a password-reset link will be sent. Please check your inbox.");
    } catch (error) {
      setError(error.message || "Unable to send the password-reset email.");
    }
  }


  return (
    <div className="auth-overlay">
      <div className="auth-card">
        <button
          type="button"
          className="auth-back"
          onClick={onClose}
          aria-label="Back to CineSphere"
        >
          <ArrowLeft size={20} />
          <span>Back to CineSphere</span>
        </button>

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Film size={27} />
          </div>
          <span>
            Cine<span>Sphere</span>
          </span>
        </div>

        <div className="auth-heading">
          <div className="auth-kicker">
            <Zap size={14} />
            YOUR NEXT CHAPTER STARTS HERE
          </div>

          <h1>
            {isResetPassword
              ? "Create a new password"
              : isForgotPassword
                ? "Reset your password"
                : isSignup
                  ? "Create your account"
                  : "Welcome back"}
          </h1>


          <p>
            {isForgotPassword
              ? "Enter your email address and we'll send you a password-reset link."
              : isSignup
                ? "Join CineSphere and build your personal movie universe."
                : "Your cinematic universe is waiting for you."}
          </p>
        </div>

        <form
          className="auth-form"
          onSubmit={
            isResetPassword
              ? handleUpdatePassword
              : isForgotPassword
                ? handleForgotPassword
                : handleSubmit
          }
        >
          {isSignup && (
            <label className="auth-label">
              Full name
              <div className="auth-input-wrap">
                <UserRound size={18} />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            </label>
          )}

          <label className="auth-label">
            Email address
            <div className="auth-input-wrap">
              <Mail size={18} />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </label>

          {(!isForgotPassword || isResetPassword) && (
            <label className="auth-label">
              Password
              <div className="auth-input-wrap">
                <LockKeyhole size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
          )}
          {isResetPassword && (<label className="auth-label">
            Confirm New Password <div className="auth-input-wrap"> <LockKeyhole size={18} />
              <input
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Confirm your new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (<EyeOff size={18} />
                ) : (<Eye size={18} />
                )} </button> </div> </label>
          )}


          {isSignup && (
            <label className="auth-label">
              Confirm password
              <div className="auth-input-wrap">
                <LockKeyhole size={18} />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="auth-eye"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </label>
          )}

          {!isSignup && (
            <div className="auth-options">
              <label className="remember-option">
                <input type="checkbox" />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                className="auth-text-button"
                onClick={() => {
                  setIsForgotPassword(true);
                  setError("");
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && (
            <p className="auth-message" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="auth-submit">
            <span>
              {isResetPassword
                ? "Update Password"
                : isForgotPassword
                  ? "Send Reset Link"
                  : isSignup
                    ? "Create account"
                    : "Sign in"}

            </span>
            <Zap size={18} />
          </button>

        </form>

        <div className="auth-switch">
          {isSignup ? "Already have an account?" : "New to CineSphere?"}

          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
            }}
          >
            {isSignup ? "Sign in" : "Create an account"}
          </button>
        </div>

        <p className="auth-terms">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>

        <div className="auth-status">
          <span className="auth-status-dot" />
          YOUR CINEMATIC UNIVERSE AWAITS
        </div>
      </div>
    </div>
  );
}

export default Auth;


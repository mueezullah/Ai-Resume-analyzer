import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { ApiError } from "lib/api";
import { useAuthStore } from "lib/authStore";

export const meta = () => [
  {
    title: "Resumind | Auth",
  },
  {
    name: "description",
    content: "Log into your account",
  },
];

const Auth = () => {
  const { isAuthenticated, isLoading, login, register } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = new URLSearchParams(location.search);
  const nextParam = searchParams.get("next");
  const next = nextParam && nextParam.startsWith("/") ? nextParam : "/";
  const initialMode =
    searchParams.get("mode") === "register" ? "register" : "login";

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate(next, { replace: true });
    }
  }, [isLoading, isAuthenticated, next, navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage("Authentication failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const toggleMode = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen flex items-center justify-center p-4">
      <div className="gradient-border shadow-lg w-full max-w-md">
        <section className="flex flex-col gap-6 bg-white rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col items-center gap-2 text-center">
            <h1>Welcome</h1>
            <h2>
              {mode === "login"
                ? "Log In to continue your Job Journey"
                : "Create an account to analyze your Resume"}
            </h2>
          </div>

          <div className="flex rounded-full bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => toggleMode("login")}
              className={`flex-1 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                mode === "login"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => toggleMode("register")}
              className={`flex-1 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                mode === "register"
                  ? "bg-white shadow text-gray-900"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "register" && (
              <div className="form-div">
                <label htmlFor="name">Name (optional)</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                />
              </div>
            )}

            <div className="form-div">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>

            <div className="form-div">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                required
                minLength={mode === "register" ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  mode === "register" ? "At least 8 characters" : "Password"
                }
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
              />
            </div>

            {errorMessage && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                {errorMessage}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || isLoading}
              className="auth-button disabled:opacity-50 disabled:cursor-not-allowed mt-2"
            >
              <p>
                {submitting
                  ? mode === "login"
                    ? "Signing you in..."
                    : "Creating account..."
                  : mode === "login"
                    ? "Log In"
                    : "Create Account"}
              </p>
            </button>
          </form>
        </section>
      </div>
    </main>
  );
};

export default Auth;

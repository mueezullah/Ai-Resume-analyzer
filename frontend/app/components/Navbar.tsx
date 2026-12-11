import { Link, useNavigate } from "react-router";
import { usePuterStore } from "lib/puter";
import { useState } from "react";

const Navbar = () => {
  const { auth } = usePuterStore();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);

    // Wait 0.5 seconds before logging out
    await new Promise((resolve) => setTimeout(resolve, 500));

    await auth.signOut();
    navigate("/auth");

    setIsLoggingOut(false);
  };

  return (
    <nav className="navbar">
      <Link to="/">
        <p className="text-2xl font-bold text-gradient">RESUMIND</p>
      </Link>
      <div className="flex flex-row space-x-2">
        <Link
          to="/upload"
          className="primary-button w-fit px-4 py-2.5 font-medium"
        >
          Upload Resume
        </Link>
        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-fit primary-button disabled:opacity-50 font-medium px-6 py-2.5 disabled:cursor-not-allowed"
        >
          {isLoggingOut ? (
            <span className="flex items-center animate-pulse justify-center gap-2">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Logging out...
            </span>
          ) : (
            "Log Out"
          )}
        </button>
      </div>
    </nav>
  );
};

export default Navbar;

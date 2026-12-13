import { useEffect, useState } from "react";
import { Link } from "react-router";
import { listResumes } from "lib/api";
import { useAuthStore } from "lib/authStore";
import Navbar from "~/components/Navbar";
import LandingPage from "~/components/LandingPage";
import ResumeCard from "~/components/ResumeCard";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Resumind" },
    { name: "description", content: "Smart feedback for your dream job!" },
  ];
}

export default function Home() {
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();

  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;

    const loadResumes = async () => {
      setLoadingResumes(true);
      setErrorMessage(null);
      try {
        const data = await listResumes();
        setResumes(data.resumes);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load resumes"
        );
      } finally {
        setLoadingResumes(false);
      }
    };

    void loadResumes();
  }, [authLoading, isAuthenticated]);

  if (authLoading) {
    return (
      <main className="bg-[url('/images/bg-main.svg')] bg-cover min-h-screen flex items-center justify-center">
        <img
          src="/images/resume-scan-2.gif"
          alt="loading"
          className="w-[200px]"
        />
      </main>
    );
  }

  if (!isAuthenticated) {
    return <LandingPage />;
  }

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />
      <section className="main-section">
        <div className="page-heading py-16">
          <h1>Track your Applications & Resume Ratings</h1>
          {!loadingResumes && resumes.length === 0 ? (
            <h2>Upload your first Resume to get feedback.</h2>
          ) : (
            <h2>Review your submissions and check AI-powered feedback.</h2>
          )}
        </div>

        {errorMessage && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 mb-6">
            {errorMessage}
          </p>
        )}

        {loadingResumes && (
          <div className="flex flex-col items-center justify-center">
            <img
              src="/images/resume-scan-2.gif"
              alt="loading"
              className="w-[200px]"
            />
          </div>
        )}

        {!loadingResumes && resumes.length > 0 && (
          <div className="resumes-section">
            {resumes.map((resume) => (
              <ResumeCard
                key={resume.id}
                resume={resume}
                onDelete={(id) => {
                  setResumes((prev) => prev.filter((r) => r.id !== id));
                }}
              />
            ))}
          </div>
        )}

        {!loadingResumes && resumes.length === 0 && (
          <div className="flex flex-col items-center justify-center mt-10 gap-4">
            <Link
              to="/upload"
              className="primary-button w-fit text-xl font-semibold"
            >
              Upload Resume
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}

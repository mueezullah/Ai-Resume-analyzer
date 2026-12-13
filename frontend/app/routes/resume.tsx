import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ApiError, getResume } from "lib/api";
import { useAuthStore } from "lib/authStore";
import ATS from "~/components/ATS";
import Details from "~/components/Details";
import Summary from "~/components/summary";

export const meta = () => [
  {
    title: "Resumind | Review",
  },
  {
    name: "description",
    content: "Detailed overview of your resume",
  },
];

const ResumeDetail = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const { id } = useParams();
  const navigate = useNavigate();

  const [resume, setResume] = useState<Resume | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate(`/auth?next=/resume/${id ?? ""}`);
    }
  }, [authLoading, isAuthenticated, id, navigate]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !id) return;

    const loadResume = async () => {
      setNotFound(false);
      setErrorMessage(null);
      try {
        const data = await getResume(id);
        setResume(data.resume);
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load resume"
        );
      }
    };

    void loadResume();
  }, [authLoading, isAuthenticated, id]);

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

  return (
    <main className="!pt-0">
      <nav className="resume-nav">
        <Link to="/" className="back-button">
          <img src="/icons/back.svg" alt="logo" className="w-2.5 h-2.5" />
          <span className="text-gray-800 text-sm font-semibold">
            Back to Homepage
          </span>
        </Link>
      </nav>

      {notFound ? (
        <section className="main-section py-20 text-center flex flex-col items-center gap-4">
          <h2 className="text-3xl font-bold !text-black">Resume not found</h2>
          <p className="text-gray-600">
            This resume does not exist or you do not have access to it.
          </p>
          <Link to="/" className="primary-button w-fit px-6 py-2.5 font-medium">
            Back to Homepage
          </Link>
        </section>
      ) : errorMessage ? (
        <section className="main-section py-20 text-center flex flex-col items-center gap-4">
          <p className="text-red-600 font-medium">{errorMessage}</p>
          <Link to="/" className="primary-button w-fit px-6 py-2.5 font-medium">
            Back to Homepage
          </Link>
        </section>
      ) : (
        <div className="flex flex-row w-full max-lg:flex-col-reverse">
          <section className="feedback-section bg-[url('/images/bg-small.svg')] bg-cover h-[100vh] sticky top-0 items-center justify-center">
            {resume?.imageUrl && resume?.resumeUrl && (
              <div className="animate-in fade-in duration-1000 bg-[#a7bff14d] p-4 rounded-2xl max-sm:m-0 h-[90%] max-w-xl:h-fit w-fit">
                <a
                  href={resume.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <img
                    src={resume.imageUrl}
                    alt="resume"
                    className="w-full h-full object-contain shadow-sm rounded-2xl"
                    title="resume"
                  />
                </a>
              </div>
            )}
          </section>

          <section className="feedback-section">
            <h2 className="text-4xl font-bold !text-black">Resume Review</h2>
            {resume?.feedback ? (
              <div className="flex flex-col gap-8 animate-in fade-in duration-1000">
                <Summary feedback={resume.feedback} />
                <ATS
                  score={resume.feedback.ATS.score || 0}
                  suggestions={resume.feedback.ATS.tips || []}
                />
                <Details feedback={resume.feedback} />
              </div>
            ) : (
              <img
                src="/images/resume-scan-2.gif"
                alt="Loading feedback"
                className="w-full"
              />
            )}
          </section>
        </div>
      )}
    </main>
  );
};

export default ResumeDetail;

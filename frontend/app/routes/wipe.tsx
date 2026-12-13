import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { deleteAllResumes, listResumes } from "lib/api";
import { useAuthStore } from "lib/authStore";

const WipeApp = () => {
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/auth?next=/wipe");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const loadResumes = async () => {
    setLoadingList(true);
    setErrorMessage(null);
    try {
      const data = await listResumes();
      setResumes(data.resumes);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load resumes"
      );
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    void loadResumes();
  }, [authLoading, isAuthenticated]);

  const handleDelete = async () => {
    if (
      !confirm(
        "WARNING: This will delete ALL your resumes and data permanently. Are you absolutely sure?"
      )
    ) {
      return;
    }

    if (
      !confirm(
        "This action cannot be undone. Click OK to proceed with deleting all data."
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await deleteAllResumes();
      setResumes([]);
      alert("All app data has been successfully deleted.");
      navigate("/");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete all data"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading || loadingList) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-4">Wipe App Data</h1>
      <p className="text-gray-600 mb-2">Authenticated as: {user?.email}</p>

      {errorMessage && (
        <div className="p-4 mb-4 text-red-600 bg-red-50 border border-red-200 rounded">
          {errorMessage}
        </div>
      )}

      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
        <p className="text-yellow-800 font-semibold">Danger Zone</p>
        <p className="text-yellow-700">
          This will permanently delete all your resumes, files, and application
          data.
        </p>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">
          Existing resumes: ({resumes.length})
        </h2>
        {resumes.length === 0 ? (
          <p className="text-gray-500 italic">No resumes found</p>
        ) : (
          <div className="flex flex-col gap-2 max-h-96 overflow-y-auto border rounded-lg p-4">
            {resumes.map((resume) => (
              <div
                key={resume.id}
                className="flex flex-row justify-between gap-4 p-2 bg-gray-50 rounded"
              >
                <p className="font-mono text-sm">
                  {resume.companyName || "Untitled"} —{" "}
                  {resume.jobTitle || "Resume"}
                </p>
                <span className="text-xs text-gray-500">{resume.id}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-md cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={handleDelete}
        disabled={isDeleting || resumes.length === 0}
      >
        {isDeleting ? "Deleting..." : "Wipe All Data"}
      </button>
    </div>
  );
};

export default WipeApp;

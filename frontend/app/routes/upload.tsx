import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { analyzeResume, ApiError } from "lib/api";
import { useAuthStore } from "lib/authStore";
import { convertPdfToImage } from "lib/pdf2image";
import FileUploader from "~/components/fileUploader";
import Navbar from "~/components/Navbar";

const Upload = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/auth?next=/upload");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const handleFileSelect = (selectedFile: File | null) => {
    setFile(selectedFile);
    setErrorMessage(null);
  };

  const handleAnalyze = async ({
    companyName,
    jobTitle,
    jobDescription,
    pdfFile,
  }: {
    companyName: string;
    jobTitle: string;
    jobDescription: string;
    pdfFile: File;
  }) => {
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      setStatusText("Converting to image...");
      const imageResult = await convertPdfToImage(pdfFile);
      if (!imageResult.file) {
        throw new Error(imageResult.error || "Failed to convert PDF to image");
      }

      const previewFile =
        imageResult.file.type === "image/png"
          ? imageResult.file
          : new File([imageResult.file], "preview.png", { type: "image/png" });

      setStatusText("Uploading & analyzing...");
      const formData = new FormData();
      formData.append("companyName", companyName);
      formData.append("jobTitle", jobTitle);
      formData.append("jobDescription", jobDescription);
      formData.append("pdf", pdfFile);
      formData.append("image", previewFile);

      const { resume } = await analyzeResume(formData);

      setStatusText("Analysis Complete, redirecting...");
      navigate(`/resume/${resume.id}`);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to analyze resume";
      setErrorMessage(message);
      setIsProcessing(false);
      setStatusText("");
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    const companyName = ((formData.get("company-name") as string) || "").trim();
    const jobTitle = ((formData.get("job-title") as string) || "").trim();
    const jobDescription = (
      (formData.get("job-description") as string) || ""
    ).trim();

    if (!companyName || !jobTitle || !jobDescription) {
      setErrorMessage(
        "Please fill in company name, job title, and job description."
      );
      return;
    }

    if (!file) {
      setErrorMessage("Please select a PDF resume to upload.");
      return;
    }

    void handleAnalyze({ companyName, jobTitle, jobDescription, pdfFile: file });
  };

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
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />
      <section className="main-section">
        <div className="page-heading py-16">
          <h1>Smart feedback for your dream job</h1>
          {isProcessing ? (
            <>
              <h2>{statusText}</h2>
              <img
                src="/images/resume-scan.gif"
                alt="Analyzing resume"
                className="w-full"
              />
            </>
          ) : (
            <h2>Drop your resume for an ATS score & improvement tips</h2>
          )}

          {errorMessage && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5 mt-4 w-full max-w-2xl">
              {errorMessage}
            </p>
          )}

          {!isProcessing && (
            <form
              id="upload-form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-4 mt-8"
            >
              <div className="form-div">
                <label htmlFor="company-name">Company Name</label>
                <input
                  type="text"
                  name="company-name"
                  id="company-name"
                  placeholder="Company Name"
                  required
                />
              </div>
              <div className="form-div">
                <label htmlFor="job-title">Job Title</label>
                <input
                  type="text"
                  name="job-title"
                  id="job-title"
                  placeholder="Job Title"
                  required
                />
              </div>
              <div className="form-div">
                <label htmlFor="job-description">Job Description</label>
                <textarea
                  rows={5}
                  name="job-description"
                  id="job-description"
                  placeholder="Job Description"
                  required
                />
              </div>
              <div className="form-div">
                <label htmlFor="uploader">Upload Resume</label>
                <FileUploader onFileSelect={handleFileSelect} />
              </div>

              <button className="primary-button" type="submit">
                Analyze Resume
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
};

export default Upload;

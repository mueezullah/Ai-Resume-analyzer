import { Link } from "react-router";
import ScoreCircle from "./ScoreCircle";
import React, { useEffect, useState, useRef } from "react";
import { usePuterStore } from "lib/puter";
import { MdDelete } from "react-icons/md";

const ResumeCard = ({
  resume: { id, companyName, jobTitle, feedback, imagePath, resumePath },
  onDelete,
}: {
  resume: Resume;
  onDelete: (id: string) => void;
}) => {
  const { fs, kv } = usePuterStore();
  const [resumeUrl, setResumeUrl] = useState("");
  const [openMenu, setOpenMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // load resume image
  useEffect(() => {
    const loadResume = async () => {
      const blob = await fs.read(imagePath);
      if (!blob) return;
      let url = URL.createObjectURL(blob);
      setResumeUrl(url);
    };
    loadResume();
  }, [imagePath]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenu(false);
      }
    };

    if (openMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openMenu]);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this resume?")) {
      return;
    }

    setIsDeleting(true);
    setOpenMenu(false);

    try {
      // Try to delete files from storage, but don't fail if they don't exist
      try {
        await fs.delete(imagePath);
      } catch (error: any) {
        if (error.code !== "subject_does_not_exist") {
          console.error("Error deleting image:", error);
        }
      }

      try {
        await fs.delete(resumePath);
      } catch (error: any) {
        if (error.code !== "subject_does_not_exist") {
          console.error("Error deleting resume file:", error);
        }
      }

      // Remove from key-value store by setting to null/empty
      await kv.set(`resume:${id}`, JSON.stringify({ deleted: true }));
      // OR you can use:
      // await kv.flush(`resume:${id}`);

      // Clean up the blob URL
      if (resumeUrl) {
        URL.revokeObjectURL(resumeUrl);
      }

      // Notify parent component to update UI
      onDelete(id);
    } catch (error) {
      console.error("Error deleting resume:", error);
      alert("Failed to delete resume. Please try again.");
      setIsDeleting(false);
    }
  };

  return (
    <div className="bg-blue-100 p-2 rounded-2xl relative inline-block">
      <div ref={menuRef}>
        {/* Three Dots Button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            setOpenMenu((prev) => !prev);
          }}
          className="absolute cursor-pointer flex space-x-1 right-3 top-1 px-2 py-1 rounded-full shadow-sm hover:bg-blue-200 transition"
          disabled={isDeleting}
        >
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
          <div className="w-1.5 h-1.5 bg-gray-400 rounded-full"></div>
        </button>

        {/* Dropdown Menu */}
        {openMenu && (
          <div className="absolute -top-13 right-1 mt-2 w-40 bg-white rounded-xl shadow-lg z-10">
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="block w-full text-left px-4 py-2 text-sm text-gray-100 cursor-pointer bg-red-500 hover:bg-[#e62222] disabled:opacity-50 rounded-xl disabled:cursor-not-allowed"
            >
              <p className="flex flex-row text-medium font-medium justify-center items-center gap-1">
                <MdDelete className="w-4 h-4" />
                {isDeleting ? "Deleting..." : "Delete Resume"}
              </p>
            </button>
          </div>
        )}
      </div>
      {/* Overlay when deleting */}
      {isDeleting && (
        <div className="absolute inset-0 bg-white bg-opacity-75 rounded-2xl flex items-center justify-center z-20">
          <p className="text-gray-700 font-semibold">Deleting...</p>
        </div>
      )}

      {/* Card */}
      <Link
        to={`/resume/${id}`}
        className="resume-card animate-in mt-4 fade-in duration-1000"
        onClick={(e) => {
          if (isDeleting) e.preventDefault();
        }}
      >
        <div className="resume-card-header">
          <div className="flex flex-col gap-2">
            {companyName && (
              <h2 className="!text-black font-bold break-words">
                {companyName}
              </h2>
            )}

            {jobTitle && (
              <h3 className="text-lg break-words text-gray-500">{jobTitle}</h3>
            )}

            {!companyName && !jobTitle && (
              <h2 className="!text-black font-bold">Resume</h2>
            )}
          </div>
          <div className="flex-shrink-0">
            <ScoreCircle score={feedback.overallScore} />
          </div>
        </div>
        {resumeUrl && (
          <div className="gradient-border animate-in fade-in duration-1000">
            <div className="w-full h-full">
              <img
                src={resumeUrl}
                alt="resume"
                className="w-full h-[350px] max-sm:h-[200px] object-cover object-top rounded-xl"
              />
            </div>
          </div>
        )}
      </Link>
    </div>
  );
};

export default ResumeCard;

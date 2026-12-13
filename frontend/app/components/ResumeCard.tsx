import React, { useEffect, useRef, useState } from "react";
import { MdDelete } from "react-icons/md";
import { Link } from "react-router";
import { deleteResume } from "lib/api";
import ScoreCircle from "./ScoreCircle";

const ResumeCard = ({
  resume: { id, companyName, jobTitle, feedback, imageUrl },
  onDelete,
}: {
  resume: Resume;
  onDelete: (id: string) => void;
}) => {
  const [openMenu, setOpenMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
      await deleteResume(id);
      onDelete(id);
    } catch (error) {
      console.error("Error deleting resume:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Failed to delete resume. Please try again."
      );
      setIsDeleting(false);
    }
  };

  return (
    <div className="bg-blue-100 p-2 rounded-2xl relative inline-block">
      <div ref={menuRef}>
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

      {isDeleting && (
        <div className="absolute inset-0 bg-white bg-opacity-75 rounded-2xl flex items-center justify-center z-20">
          <p className="text-gray-700 font-semibold">Deleting...</p>
        </div>
      )}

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
        {imageUrl && (
          <div className="gradient-border animate-in fade-in duration-1000">
            <div className="w-full h-full">
              <img
                src={imageUrl}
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

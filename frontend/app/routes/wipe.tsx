import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { usePuterStore } from "../../lib/puter";

const WipeApp = () => {
    const { auth, isLoading, error, clearError, fs, ai, kv } = usePuterStore();
    const navigate = useNavigate();
    const [files, setFiles] = useState<FSItem[]>([]);
    const [isDeleting, setIsDeleting] = useState(false);

    const loadFiles = async () => {
        const files = (await fs.readDir("./")) as FSItem[];
        setFiles(files);
    };

    useEffect(() => {
        loadFiles();
    }, []);

    useEffect(() => {
        if (!isLoading && !auth.isAuthenticated) {
            navigate("/auth?next=/wipe");
        }
    }, [isLoading]);

    const handleDelete = async () => {
        if (!confirm("⚠️ WARNING: This will delete ALL your resumes and data permanently. Are you absolutely sure?")) {
            return;
        }

        if (!confirm("This action cannot be undone. Click OK to proceed with deleting all data.")) {
            return;
        }

        setIsDeleting(true);

        try {
            // Delete all files
            for (const file of files) {
                try {
                    await fs.delete(file.path);
                } catch (error) {
                    console.error(`Failed to delete ${file.name}:`, error);
                }
            }
            
            // Flush all KV data
            await kv.flush();
            
            // Reload files to show empty state
            await loadFiles();
            
            alert("All app data has been successfully deleted.");
            navigate("/");
        } catch (error) {
            console.error("Error wiping app data:", error);
            alert("Failed to delete all data. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    if (isLoading) {
        return <div className="p-8">Loading...</div>;
    }

    if (error) {
        return <div className="p-8 text-red-600">Error: {error}</div>;
    }

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-4">Wipe App Data</h1>
            <p className="text-gray-600 mb-2">Authenticated as: {auth.user?.username}</p>
            
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
                <p className="text-yellow-800 font-semibold">⚠️ Danger Zone</p>
                <p className="text-yellow-700">This will permanently delete all your resumes, files, and application data.</p>
            </div>

            <div className="mb-6">
                <h2 className="text-xl font-semibold mb-2">Existing files: ({files.length})</h2>
                {files.length === 0 ? (
                    <p className="text-gray-500 italic">No files found</p>
                ) : (
                    <div className="flex flex-col gap-2 max-h-96 overflow-y-auto border rounded-lg p-4">
                        {files.map((file) => (
                            <div key={file.id} className="flex flex-row gap-4 p-2 bg-gray-50 rounded">
                                <p className="font-mono text-sm">{file.name}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <button
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-md cursor-pointer font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleDelete}
                disabled={isDeleting || files.length === 0}
            >
                {isDeleting ? "Deleting..." : "🗑️ Wipe All App Data"}
            </button>
        </div>
    );
};

export default WipeApp;
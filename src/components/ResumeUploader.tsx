import { ResumeSummary } from "@/components/ResumeSummary";
import type { ResumeRecord } from "@/types/resume";

type ResumeUploaderProps = {
  resumes: ResumeRecord[];
  activeResumeId: string;
  uploadedCount?: number;
  errorCode?: string;
};

function getUploadErrorMessage(errorCode?: string) {
  switch (errorCode) {
    case "missing-files":
      return "Choose one or more resume files before uploading.";
    case "upload-failed":
      return "We could not read one of those resumes. Please try PDF, DOCX, DOC, TXT, JPG, JPEG, or PNG files.";
    default:
      return "";
  }
}

export function ResumeUploader({ resumes, activeResumeId, uploadedCount, errorCode }: ResumeUploaderProps) {
  const activeResume = resumes.find((resume) => resume.id === activeResumeId) ?? resumes[0] ?? null;
  const uploadError = getUploadErrorMessage(errorCode);
  const totalSkills = activeResume?.parsedProfile.skills.length ?? 0;
  const totalTitles = activeResume?.parsedProfile.pastJobTitles.length ?? 0;
  const totalTools = activeResume?.parsedProfile.tools.length ?? 0;

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <div className="space-y-6">
        <div className="panel p-6">
          <div className="rounded-[2rem] border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <p className="eyebrow">Upload Resume</p>
            <h3 className="mt-4 text-2xl font-semibold text-slate-950">Choose your resume files, then upload them together</h3>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Use one polished resume or compare multiple versions. This is the file set the rest of the site will rely on for matching.
            </p>

            <form
              action="/api/resume/upload"
              method="POST"
              encType="multipart/form-data"
              className="mx-auto mt-6 max-w-xl rounded-[1.75rem] border border-slate-200 bg-white p-5 text-center shadow-sm"
            >
              <label htmlFor="resume-upload-input" className="block text-sm font-semibold text-slate-900">
                Choose Files Here
              </label>
              <input
                id="resume-upload-input"
                name="files"
                className="mt-3 block w-full cursor-pointer rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-full file:border-0 file:bg-slate-950 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
                type="file"
                accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                multiple
                aria-label="Choose resume files"
              />
              <p className="mt-3 text-xs leading-5 text-slate-500">Accepted: PDF, DOCX, DOC, TXT, JPG, JPEG, PNG</p>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left">
                <h4 className="text-sm font-semibold text-slate-900">Before you upload</h4>
                <p className="mt-1 text-xs text-slate-500">
                  Choose the file set in the picker above, then click Upload Selected Files. The resume previews on the right update after the scan finishes.
                </p>
                <button className="button-primary mt-4 w-full sm:w-auto" type="submit" style={{ color: "#ffffff" }}>
                  Upload Selected Files
                </button>
              </div>
            </form>

            {uploadedCount ? (
              <p className="mt-4 text-sm text-emerald-700">
                {uploadedCount === 1 ? "1 resume uploaded successfully." : `${uploadedCount} resumes uploaded successfully.`}
              </p>
            ) : null}
            {uploadError ? <p className="mt-4 text-sm text-rose-600">{uploadError}</p> : null}
          </div>
        </div>

        <div className="panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Uploaded resumes</h3>
              <p className="text-sm text-slate-600">Pick the version you want the search engine to use.</p>
            </div>
            {activeResume ? (
              <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                <span className="badge">{totalSkills} skills</span>
                <span className="badge">{totalTitles} titles</span>
                <span className="badge">{totalTools} tools</span>
              </div>
            ) : null}
          </div>
          <div className="mt-4 space-y-3">
            {resumes.length > 0 ? (
              resumes.map((resume) => (
                <div
                  key={resume.id}
                  className={`rounded-2xl border p-4 ${
                    resume.id === activeResume?.id ? "border-teal-300 bg-teal-50/50" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{resume.fileName}</p>
                      <p className="text-sm text-slate-500">{resume.parsedProfile.name || "Uploaded resume"}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {resume.parsedProfile.possibleJobCategories.slice(0, 3).map((category) => (
                          <span key={category} className="badge">
                            {category}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <form action="/api/resume/select" method="POST">
                        <input type="hidden" name="resumeId" value={resume.id} />
                        <button
                          className={resume.id === activeResume?.id ? "button-primary" : "button-secondary"}
                          style={resume.id === activeResume?.id ? { color: "#ffffff" } : { color: "#334155" }}
                          type="submit"
                        >
                          {resume.id === activeResume?.id ? "Selected" : "Use This Resume"}
                        </button>
                      </form>
                      <form action="/api/resume/delete" method="POST">
                        <input type="hidden" name="resumeId" value={resume.id} />
                        <button className="button-secondary" type="submit">
                          Delete
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No resumes uploaded yet.</p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {activeResume ? (
          <ResumeSummary profile={activeResume.parsedProfile} />
        ) : (
          <div className="panel p-6">
            <h3 className="text-lg font-semibold text-slate-950">Resume summary</h3>
            <p className="mt-2 text-sm text-slate-600">Upload a resume to see the extracted text and your job-search profile.</p>
          </div>
        )}

        <div className="panel p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-950">Uploaded resume previews</h3>
              <p className="mt-2 text-sm text-slate-600">
                Review the original file, the extracted text, and the profile summary in one place before you move to job search.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {resumes.length > 0 ? (
              resumes.map((resume) => (
                <div
                  key={resume.id}
                  className={`rounded-3xl border p-4 ${
                    resume.id === activeResume?.id ? "border-teal-300 bg-teal-50/60" : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-base font-semibold text-slate-950">{resume.fileName}</h4>
                      <p className="mt-1 text-sm text-slate-600">
                        {resume.parsedProfile.name || "Uploaded resume"}
                      </p>
                    </div>
                    <span className="badge">{resume.id === activeResume?.id ? "Selected resume" : "Uploaded"}</span>
                  </div>

                  <div className="mt-4 space-y-4">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">Original uploaded file</p>
                          <p className="mt-1 text-xs text-slate-500">
                            This is the actual uploaded file, shown directly in the browser whenever the format supports inline preview.
                          </p>
                        </div>
                        <div className="text-right text-xs text-slate-500">
                          <p>{resume.parsedProfile.email || "No email detected yet"}</p>
                          <p>{resume.parsedProfile.phone || "No phone detected yet"}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <OriginalResumePreview resume={resume} />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-sm font-semibold text-slate-900">Extracted resume text</p>
                      <p className="mt-1 text-xs text-slate-500">This is the text the app read from your file for matching and analysis.</p>
                      <textarea
                        className="input-base mt-3 min-h-72 font-mono text-xs leading-6"
                        value={resume.extractedText}
                        readOnly
                      />
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                      <p className="text-sm font-semibold text-slate-900">Quick summary</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {resume.parsedProfile.summary || "No summary extracted yet."}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {resume.parsedProfile.skills.slice(0, 8).map((skill) => (
                          <span key={skill} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Uploaded resumes will appear here as soon as they are scanned.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function OriginalResumePreview({ resume }: { resume: ResumeRecord }) {
  const previewUrl = `/api/resume/file?resumeId=${resume.id}`;
  const mimeType = resume.originalMimeType || "";

  if (mimeType.startsWith("image/")) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        {/* Native img is the most reliable way to render session-protected local file previews. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={previewUrl} alt={resume.fileName} className="max-h-[32rem] w-full object-contain bg-white" loading="lazy" />
      </div>
    );
  }

  if (mimeType === "application/pdf") {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <iframe title={resume.fileName} src={previewUrl} className="h-[32rem] w-full bg-white" />
      </div>
    );
  }

  if (mimeType.startsWith("text/plain")) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <iframe title={resume.fileName} src={previewUrl} className="h-[32rem] w-full bg-white" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="text-sm font-medium text-slate-900">{resume.fileName}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        This file type does not preview well inside the browser, but the original upload is saved and can still be opened directly.
      </p>
      <a className="button-secondary mt-4 inline-flex" href={previewUrl} target="_blank" rel="noreferrer">
        Open Original File
      </a>
    </div>
  );
}

import { ArrowLeft, Camera, Check, ImagePlus, Trash2, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function getErrorMessage(error) {
  return error?.response?.data?.detail || "We could not update your profile photo. Please try again.";
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [cropPosition, setCropPosition] = useState(50);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [showDiscardDialog, setShowDiscardDialog] = useState(false);
  const historyGuardActiveRef = useRef(false);
  const isDiscardingRef = useRef(false);

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  useEffect(() => {
    if (!selectedFile) return undefined;

    const guardedState = { ...window.history.state, profilePhotoGuard: true };
    window.history.pushState(guardedState, "", window.location.href);
    historyGuardActiveRef.current = true;

    function handlePopState() {
      if (isDiscardingRef.current) return;
      window.history.pushState(guardedState, "", window.location.href);
      setShowDiscardDialog(true);
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (historyGuardActiveRef.current && !isDiscardingRef.current) {
        window.history.go(-1);
      }
      historyGuardActiveRef.current = false;
    };
  }, [selectedFile]);

  function openPicker() {
    setMessage({ type: "", text: "" });
    fileInputRef.current?.click();
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ACCEPTED_TYPES.has(file.type)) {
      setMessage({ type: "error", text: "Please choose a JPEG, PNG, WebP, or GIF image." });
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setMessage({ type: "error", text: "Profile photos must be 5 MB or smaller." });
      return;
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const nextPreviewUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextPreviewUrl;
    setSelectedFile(file);
    setPreviewUrl(nextPreviewUrl);
    setCropPosition(50);
    setMessage({ type: "", text: "" });
  }

  function cancelPreview() {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setSelectedFile(null);
    setPreviewUrl(null);
    setCropPosition(50);
    setMessage({ type: "", text: "" });
  }

  function goBack() {
    if (selectedFile) {
      setShowDiscardDialog(true);
      return;
    }
    navigate(-1);
  }

  function discardChanges() {
    isDiscardingRef.current = true;
    setShowDiscardDialog(false);
    cancelPreview();
    window.history.go(-2);
  }

  async function savePhoto() {
    if (!selectedFile) return;
    setIsSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const formData = new FormData();
      formData.append("photo", selectedFile);
      const response = await api.post("/auth/me/profile-photo", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser(response.data);
      cancelPreview();
      setMessage({ type: "success", text: "Profile photo updated successfully." });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  }

  async function removePhoto() {
    if (!user?.profile_photo_data) return;
    if (!window.confirm("Remove your profile photo?")) return;

    setIsSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const response = await api.delete("/auth/me/profile-photo");
      updateUser(response.data);
      setMessage({ type: "success", text: "Profile photo removed. The default avatar is now active." });
    } catch (error) {
      setMessage({ type: "error", text: getErrorMessage(error) });
    } finally {
      setIsSaving(false);
    }
  }

  const imageUrl = previewUrl || user?.profile_photo_data;
  const imageStyle = previewUrl ? { objectPosition: `50% ${cropPosition}%` } : undefined;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={goBack}
            className="mb-3 inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-ink-700 hover:bg-ink-50 hover:text-ink-900"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Back
          </button>
          <h2 className="text-xl font-semibold text-ink-900">Profile & settings</h2>
          <p className="mt-1 text-sm text-ink-500">Manage your account details and profile photo.</p>
        </div>
        <button
          type="button"
          onClick={goBack}
          aria-label="Close profile settings"
          title="Close"
          className="shrink-0 rounded-md p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="rounded-lg border border-ink-100 bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="shrink-0">
            <button
              type="button"
              onClick={openPicker}
              aria-label={imageUrl ? "Change profile photo" : "Add profile photo"}
              className="group relative block h-28 w-28 overflow-hidden rounded-full bg-brand-100 text-brand-700 ring-1 ring-ink-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              {imageUrl ? (
                <img src={imageUrl} alt="Profile" style={imageStyle} className="h-full w-full object-cover" />
              ) : (
                <UserRound size={42} className="mx-auto" aria-hidden="true" />
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Camera size={24} aria-hidden="true" />
              </span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
              aria-label="Choose a profile photo"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-ink-900">Profile photo</h3>
            <p className="mt-1 text-sm text-ink-500">Use a clear image up to 5 MB. On supported phones, the picker can use your camera or gallery.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={openPicker} className="inline-flex items-center gap-2 rounded-md bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600">
                <ImagePlus size={16} />
                {imageUrl ? "Change Photo" : "Add Photo"}
              </button>
              {user?.profile_photo_data && !previewUrl && (
                <button type="button" onClick={removePhoto} disabled={isSaving} className="inline-flex items-center gap-2 rounded-md border border-ink-100 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60">
                  <Trash2 size={16} />
                  Remove Photo
                </button>
              )}
            </div>
          </div>
        </div>

        {previewUrl && (
          <div className="mt-6 rounded-md border border-ink-100 bg-ink-50 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink-900">Preview</h3>
                <p className="mt-1 text-xs text-ink-500">Adjust the vertical position before saving.</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={cancelPreview} disabled={isSaving} className="inline-flex items-center gap-2 rounded-md border border-ink-100 px-3 py-2 text-sm font-medium text-ink-700 hover:bg-[var(--bg-surface)] disabled:opacity-60">
                  <X size={16} />
                  Cancel
                </button>
                <button type="button" onClick={savePhoto} disabled={isSaving} className="inline-flex items-center gap-2 rounded-md bg-brand-500 px-3 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
                  <Check size={16} />
                  {isSaving ? "Saving…" : "Save Photo"}
                </button>
              </div>
            </div>
            <label className="mt-4 block text-xs font-medium text-ink-700" htmlFor="crop-position">
              Image position
              <input id="crop-position" type="range" min="0" max="100" value={cropPosition} onChange={(event) => setCropPosition(event.target.value)} className="mt-2 w-full accent-[var(--brand-500)]" />
            </label>
          </div>
        )}

        {message.text && (
          <p role="status" className={`mt-4 text-sm ${message.type === "error" ? "text-red-600" : "text-green-700 dark:text-green-400"}`}>
            {message.text}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-ink-100 bg-[var(--bg-surface)] p-5 shadow-sm sm:p-6">
        <h3 className="text-base font-semibold text-ink-900">Account information</h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Name</dt><dd className="mt-1 text-sm text-ink-900">{user?.name}</dd></div>
          <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Email</dt><dd className="mt-1 break-all text-sm text-ink-900">{user?.email}</dd></div>
          <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Role</dt><dd className="mt-1 text-sm text-ink-900">{user?.role}</dd></div>
          <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-500">Status</dt><dd className="mt-1 text-sm text-ink-900">{user?.is_active ? "Active" : "Inactive"}</dd></div>
        </dl>
      </div>

      <ConfirmDialog
        open={showDiscardDialog}
        title="Discard unsaved changes?"
        description="Your selected photo and crop position have not been saved."
        confirmLabel="Discard Changes"
        cancelLabel="Continue Editing"
        onConfirm={discardChanges}
        onCancel={() => setShowDiscardDialog(false)}
      />
    </section>
  );
}

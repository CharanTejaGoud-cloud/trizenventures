import { useEffect, useRef, useState } from "react";
import { Camera, Upload, X } from "lucide-react";
import Alert from "./Alert";
import Button from "./Button";
import {
  ALLOWED_PROFILE_PHOTO_TYPES,
  MAX_PROFILE_PHOTO_BYTES,
} from "../utils/constants";
import { uploadMyProfilePhoto } from "../services/provider.service";

export default function ProfilePhotoUploader({
  photo,
  onUploaded,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Object URLs hold the selected file in memory until we revoke them.
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const resetInput = () => {
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    setSuccess("");

    if (!ALLOWED_PROFILE_PHOTO_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      resetInput();
      return;
    }

    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      setError("The image must be 5 MB or smaller.");
      resetInput();
      return;
    }

    setPreviewUrl((oldUrl) => {
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      return URL.createObjectURL(file);
    });
    setSelectedFile(file);
  };

  const cancelSelection = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setError("");
    resetInput();
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const updatedProfile = await uploadMyProfilePhoto(selectedFile);
      onUploaded(updatedProfile);
      setSuccess("Profile photo updated.");
      setSelectedFile(null);
      setPreviewUrl("");
      resetInput();
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const imageUrl = previewUrl || photo?.url;

  return (
    <div>
      <div className="flex flex-col items-center text-center">
        <div className="relative">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Provider profile"
              className="h-28 w-28 rounded-2xl object-cover ring-4 ring-white shadow"
            />
          ) : (
            <div className="flex h-28 w-28 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 ring-4 ring-white shadow">
              <Camera className="h-10 w-10" aria-hidden="true" />
            </div>
          )}
        </div>

        <p className="mt-4 text-sm font-medium text-slate-900">
          {previewUrl ? "New photo preview" : "Profile photo"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          JPG, PNG, or WebP · max 5 MB
        </p>

        {!disabled && (
          <div className="mt-4 flex w-full flex-col gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              className="sr-only"
              aria-label="Choose a profile photo"
            />

            {selectedFile ? (
              <div className="flex gap-2">
                <Button
                  onClick={handleUpload}
                  loading={uploading}
                  className="flex-1"
                >
                  {uploading ? (
                    "Uploading..."
                  ) : (
                    <>
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Upload photo
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={cancelSelection}
                  disabled={uploading}
                  aria-label="Cancel photo selection"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="w-full"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {photo?.url ? "Change photo" : "Choose photo"}
              </Button>
            )}
          </div>
        )}
      </div>

      {error && (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      )}
      {success && (
        <Alert variant="success" className="mt-4">
          {success}
        </Alert>
      )}
    </div>
  );
}

import multer from "multer";
import { ApiError } from "../utils/apiError.js";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_DOCUMENT_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  "application/pdf",
];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENT_SIZE_BYTES = 5 * 1024 * 1024;

// Memory storage keeps files off the server disk. Multer gives us a Buffer,
// which we stream straight to Cloudinary.
const storage = multer.memoryStorage();

const imageFileFilter = (_req, file, callback) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    callback(
      new ApiError(400, "Only JPG, PNG, or WebP images are allowed")
    );
    return;
  }
  callback(null, true);
};

const documentFileFilter = (_req, file, callback) => {
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.mimetype)) {
    callback(
      new ApiError(400, "Only JPG, PNG, WebP, or PDF documents are allowed")
    );
    return;
  }
  callback(null, true);
};

export const uploadProfilePhoto = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter: imageFileFilter,
}).single("photo");

export const uploadVerificationDocument = multer({
  storage,
  limits: { fileSize: MAX_DOCUMENT_SIZE_BYTES },
  fileFilter: documentFileFilter,
}).single("document");

import multer from "multer";
import { ApiError } from "../utils/apiError.js";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

// Memory storage keeps files off the server disk. Multer gives us a Buffer,
// which we stream straight to Cloudinary.
const storage = multer.memoryStorage();

const fileFilter = (_req, file, callback) => {
  if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    callback(
      new ApiError(400, "Only JPG, PNG, or WebP images are allowed")
    );
    return;
  }
  callback(null, true);
};

export const uploadProfilePhoto = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_SIZE_BYTES },
  fileFilter,
}).single("photo");

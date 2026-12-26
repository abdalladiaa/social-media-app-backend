import multer, { memoryStorage } from "multer";
import { injectable } from "tsyringe";
import AppError from "../../pkg/error/error.js";

@injectable()
export class MulterService {
  uploadFile(allowedTypes: string | string[]) {
    const types = Array.isArray(allowedTypes) ? allowedTypes : [allowedTypes];

    return multer({
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (req, file, cb) => {
        if (!types.includes(file.mimetype)) {
          return cb(
            new AppError(`Only ${types.join(", ")} files are allowed`, 400),
          );
        }
        cb(null, true);
      },
    });
  }

  uploadSingle(fieldName: string, allowedFiles: string | string[]) {
    return this.uploadFile(allowedFiles).single(fieldName);
  }

  uploadArray(
    fieldName: string,
    allowedFiles: string | string[],
    maxCount?: number,
  ) {
    return this.uploadFile(allowedFiles).array(fieldName, maxCount);
  }
}

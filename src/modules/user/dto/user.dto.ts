import { z } from "zod";
import type { MulterFileType } from "../../../lib/types/multerFile.type.js";
import {
  objectIdValidate,
  phoneNumberValidate,
} from "../../../lib/validation/validators.js";
import { GenderEnum } from "../../../lib/types/enum/user.enum.js";
import { UploadMimeTypes } from "../../../lib/constants/file.constants.js";

export const uploadProfilePictureDtoSchema = z.object({
  userId: objectIdValidate,
});

export const generatePreSignedUploadProfileDtoSchema = z
  .object({
    contentType: z.string().refine(
      (contentType) => UploadMimeTypes.PROFILE_IMAGE.includes(contentType),
      "Unsupported profile picture type",
    ),
    originalname: z.string().trim().min(1).max(255),
  })
  .strict();

export const updateUserProfile = z
  .object({
    firstName: z.string().trim().min(3).max(20).optional(),
    lastName: z.string().trim().min(3).max(20).optional(),
    phone: phoneNumberValidate.optional(),
    gender: z.enum(GenderEnum).optional().optional(),
  })
  .strict();

export const searchUserDto = z.object({
  userId: objectIdValidate,
});

export const followAndUnfollow = z.object({
  userId: objectIdValidate,
});

export const sendFriendRequestSchema = z.object({
  receiverId: objectIdValidate,
});

export const friendRequestIdParamsSchema = z.object({
  requestId: objectIdValidate,
});

export type UploadProfilePictureDto = z.infer<
  typeof uploadProfilePictureDtoSchema
> &
  MulterFileType;

export type GeneratePreSignedUploadProfileDto = z.infer<
  typeof generatePreSignedUploadProfileDtoSchema
>;

export type CreateFriendRequestDto = z.infer<typeof sendFriendRequestSchema>;

export type updateUserProfileDto = z.infer<typeof updateUserProfile>;

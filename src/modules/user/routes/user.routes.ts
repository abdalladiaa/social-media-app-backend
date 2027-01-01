import { Router } from "express";
import type { UserController } from "../controllers/user.controller.js";
import { auth } from "../../../middleware/auth.middleware.js";

import { UploadMimeTypes } from "../../../lib/constants/file.constants.js";
import type { MulterService } from "../../../lib/media/multer.js";
import {
  fileValidationMiddleware,
  validateDto,
} from "../../../middleware/validation.middleware.js";
import container from "../../../lib/di/container.js";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import {
  friendRequestIdParamsSchema,
  followAndUnfollow,
  generatePreSignedUploadProfileDtoSchema,
  sendFriendRequestSchema,
  searchUserDto,
  updateUserProfile,
} from "../dto/user.dto.js";

const userRouter = Router();

const userController = container.resolve<UserController>(
  CONTAINER_TOKENS.controllers.userController,
);
const multerService = container.resolve<MulterService>(
  CONTAINER_TOKENS.services.multerService,
);

userRouter.get("/get-profile", auth(), userController.getProfile);
userRouter.patch(
  "/upload-profile-pic",
  auth(),
  multerService.uploadSingle("pp", UploadMimeTypes.PROFILE_IMAGE),
  fileValidationMiddleware(UploadMimeTypes.PROFILE_IMAGE),
  userController.uploadProfilePicture,
);
userRouter.post(
  "/upload-profile-pic/presigned-url",
  auth(),
  validateDto(generatePreSignedUploadProfileDtoSchema, "body"),
  userController.generatePreSignedUploadProfile,
);
userRouter.get(
  "/profile-pic/presigned-url",
  auth(),
  userController.getProfilePicPresigned,
);
userRouter.patch(
  "/update-profile",
  validateDto(updateUserProfile),
  auth(),
  userController.updateUserProfile,
);
userRouter.get("/suggestion", auth() , userController.suggestionUsers)
userRouter.get("/search/:userId" , validateDto(searchUserDto, "params") , auth() , userController.search)
userRouter.post(
  "/send-friend-request/:receiverId",
  validateDto(sendFriendRequestSchema , "params"),
  auth(),
  userController.sendFriendRequest,
);
userRouter.get(
  "/get-friend-requests",
  auth(),
  userController.getFriendRequests,
);
userRouter.patch(
  "/accept-friend-request/:requestId",
  auth(),
  validateDto(friendRequestIdParamsSchema, "params"),
  userController.acceptFriendRequest,
);
userRouter.patch(
  "/reject-friend-request/:requestId",
  auth(),
  validateDto(friendRequestIdParamsSchema, "params"),
  userController.rejectFriendRequest,
);

export default userRouter;

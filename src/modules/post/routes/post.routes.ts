import { Router } from "express";
import { auth } from "../../../middleware/auth.middleware.js";
import { UploadMimeTypes } from "../../../lib/constants/file.constants.js";
import type { MulterService } from "../../../lib/media/multer.js";
import {
  fileValidationMiddleware,
  validateDto,
} from "../../../middleware/validation.middleware.js";
import container from "../../../lib/di/container.js";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import type { PostController } from "../controllers/post.controller.js";
import {
  createPostDtoSchema,
  postIdParamsSchema,
  updatePostDtoSchema,
} from "../dto/post.dto.js";

const postRouter = Router();
const postController = container.resolve<PostController>(
  CONTAINER_TOKENS.controllers.postController,
);
const multerService = container.resolve<MulterService>(
  CONTAINER_TOKENS.services.multerService,
);

postRouter.post(
  "/",
  auth(),
  multerService.uploadSingle("file", UploadMimeTypes.PROFILE_IMAGE),
  fileValidationMiddleware(UploadMimeTypes.PROFILE_IMAGE, false),
  validateDto(createPostDtoSchema),
  postController.createPost,
);
postRouter.get("/", auth(), postController.getPosts);
postRouter.get(
  "/:postId",
  auth(),
  validateDto(postIdParamsSchema, "params"),
  postController.getPost,
);
postRouter.patch(
  "/:postId",
  auth(),
  validateDto(postIdParamsSchema, "params"),
  multerService.uploadSingle("file", UploadMimeTypes.PROFILE_IMAGE),
  fileValidationMiddleware(UploadMimeTypes.PROFILE_IMAGE, false),
  validateDto(updatePostDtoSchema),
  postController.updatePost,
);
postRouter.delete(
  "/:postId",
  auth(),
  validateDto(postIdParamsSchema, "params"),
  postController.deletePost,
);

export default postRouter;

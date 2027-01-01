import { container } from "tsyringe";
import { UserService } from "../../modules/user/services/user.service.js";
import { CONTAINER_TOKENS } from "../constants/di-tokens.constants.js";
import { AuthService } from "../../modules/auth/services/auth.service.js";
import { UserController } from "../../modules/user/controllers/user.controller.js";
import { AuthController } from "../../modules/auth/controllers/auth.controller.js";
import { UserRepository } from "../../modules/user/repositories/user.repo.js";
import { PostRepository } from "../../modules/post/repositories/post.repo.js";
import { PostService } from "../../modules/post/services/post.service.js";
import { PostController } from "../../modules/post/controllers/post.controller.js";
import { CommentRepository } from "../../modules/comment/repositories/comment.repo.js";
import { CommentService } from "../../modules/comment/services/comment.service.js";
import { CommentController } from "../../modules/comment/controllers/comment.controller.js";
import { FriendRequestRepository } from "../../modules/user/repositories/friend-request.repo.js";
import { s3CloudProvider } from "../cloud/init.js";
import cacheClient from "../cache/init.js";
import  { firebaseProvider, nodeMailerProvider } from "../notification/init.js";
import otpService from "../services/otp.service.js";
import securityService from "../services/security.service.js";
import tokenService from "../services/token.service.js";
import { MulterService } from "../media/multer.js";


// services
container.registerSingleton(CONTAINER_TOKENS.services.userService ,UserService)
container.registerSingleton(CONTAINER_TOKENS.services.authService ,AuthService)
container.registerSingleton(CONTAINER_TOKENS.services.postService, PostService)
container.registerSingleton(CONTAINER_TOKENS.services.commentService, CommentService)
container.registerSingleton(CONTAINER_TOKENS.services.multerService, MulterService)

// controllers
container.registerSingleton(CONTAINER_TOKENS.controllers.userController, UserController)
container.registerSingleton(CONTAINER_TOKENS.controllers.authController, AuthController)
container.registerSingleton(CONTAINER_TOKENS.controllers.postController, PostController)
container.registerSingleton(CONTAINER_TOKENS.controllers.commentController, CommentController)

// repositories
container.registerSingleton(CONTAINER_TOKENS.repositories.userRepository, UserRepository)
container.registerSingleton(CONTAINER_TOKENS.repositories.postRepository, PostRepository)
container.registerSingleton(CONTAINER_TOKENS.repositories.commentRepository, CommentRepository)
container.registerSingleton(CONTAINER_TOKENS.repositories.friendRequestRepository, FriendRequestRepository)

// utils
container.registerInstance(CONTAINER_TOKENS.utils.cloudProvider ,s3CloudProvider)
container.registerInstance(CONTAINER_TOKENS.utils.cacheProvider ,cacheClient)
container.registerInstance(CONTAINER_TOKENS.utils.nodeMailerProvider ,nodeMailerProvider)
container.registerInstance(CONTAINER_TOKENS.utils.otpService, otpService)
container.registerInstance(CONTAINER_TOKENS.utils.securityService, securityService)
container.registerInstance(CONTAINER_TOKENS.utils.tokenService, tokenService)
container.registerInstance(CONTAINER_TOKENS.utils.firebaseProvider , firebaseProvider)
export default container
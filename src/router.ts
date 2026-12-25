import { Router } from "express";
import authRouter from "./modules/auth/routes/auth.routes.js";
import userRouter from "./modules/user/routes/user.routes.js";
import postRouter from "./modules/post/routes/post.routes.js";
import commentRouter from "./modules/comment/routes/comment.routes.js";
import { GQLHandler } from "./modules/graphql/index.js";

export const router = Router();

router.use("/auth", authRouter);
router.use("/user", userRouter);
router.use("/post", postRouter);
router.use("/comment", commentRouter);
router.all("/graphql", GQLHandler);

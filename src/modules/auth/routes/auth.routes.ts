import { Router } from "express";
import { auth } from "../../../middleware/auth.middleware.js";
import { TokenTypeEnum } from "../../../lib/types/enum/token.enum.js";
import container from "../../../lib/di/container.js";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import {
  forgotPasswordDtoSchema,
  loginDtoSchema,
  logInWithGoogleDtoSchema,
  registerDtoSchema,
  resetPasswordDtoSchema,
  sendOtpDtoSchema,
  verifyAccountDtoSchema,
  verifyTwoStepDtoSchema,
} from "../dto/auth.dto.js";
import type { AuthController } from "../controllers/auth.controller.js";
import { validateDto } from "../../../middleware/validation.middleware.js";

const authRouter = Router();
const authController = container.resolve<AuthController>(
  CONTAINER_TOKENS.controllers.authController,
);

authRouter.post(
  "/register",
  validateDto(registerDtoSchema, "body"),
  authController.register,
);
authRouter.patch(
  "/verify-account",
  validateDto(verifyAccountDtoSchema, "body"),
  authController.verifyAccount,
);
authRouter.post(
  "/send-otp",
  validateDto(sendOtpDtoSchema),
  authController.sendOtp,
);
authRouter.post(
  "/forgot-password",
  validateDto(forgotPasswordDtoSchema, "body"),
  authController.forgotPassword,
);
authRouter.patch(
  "/reset-password",
  validateDto(resetPasswordDtoSchema, "body"),
  authController.resetPassword,
);
authRouter.post(
  "/login",
  validateDto(loginDtoSchema, "body"),
  authController.login,
);
authRouter.post(
  "/verify-2fa",
  auth(TokenTypeEnum.TWO_FACTOR_TOKEN),
  validateDto(verifyTwoStepDtoSchema, "body"),
  authController.verifyTwoStep,
);
authRouter.post(
  "/rotate-token",
  auth(TokenTypeEnum.REFRESH_TOKEN),
  authController.rotateToken,
);
authRouter.post(
  "/login-with-google",
  validateDto(logInWithGoogleDtoSchema, "body"),
  authController.loginWithGoogle,
);
authRouter.post(
  "/revoke-token",
  auth(TokenTypeEnum.REFRESH_TOKEN),
  authController.revokeToken,
);

authRouter.delete(
  "/soft-delete",
  auth(TokenTypeEnum.ACCESS_TOKEN),
  authController.softDelete,
);

export default authRouter;

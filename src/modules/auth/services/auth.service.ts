import { OtpSendEmailEnum } from "../../../lib/types/enum/send-email.enum.js";
import { ProviderEnum } from "../../../lib/types/enum/user.enum.js";
import type { OtpService } from "../../../lib/services/otp.service.js";
import type { SecurityService } from "../../../lib/services/security.service.js";
import userError from "../../user/errors/user.error.js";
import type { UserRepository } from "../../user/repositories/user.repo.js";
import type {
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyAccountDto,
} from "../dto/auth.dto.js";
import { emailOTPExpiresIn } from "../../../lib/constants/constants.js";
import { generateRandomUUID } from "../../../utils/random/random.js";
import type { TokenServices } from "../../../lib/services/token.service.js";
import { TokenTypeEnum } from "../../../lib/types/enum/token.enum.js";
import { OtpPurposeEnum } from "../../../lib/types/enum/otp-purpose.enum.js";
import type { UserPayload } from "../../../lib/types/interfaces/userPayload.interface.js";
import type { IUser } from "../../../lib/types/interfaces/user.interface.js";
import authError from "../errors/auth.error.js";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  TooManyRequestsException,
  UnAuthorizedException,
} from "../../../lib/error/exception.error.js";
import { inject, injectable } from "tsyringe";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import AppError from "../../../pkg/error/error.js";
import type { ICacheProvider } from "../../../lib/types/interfaces/cach.interface.js";
import { userRevokeTokenKey } from "../../../utils/cache/userRevokeTokenKey.js";
import type { HydratedDocument } from "mongoose";

@injectable()
export class AuthService {
  constructor(
    @inject(CONTAINER_TOKENS.repositories.userRepository)
    private readonly userRepository: UserRepository,
    @inject(CONTAINER_TOKENS.utils.otpService)
    private readonly otpService: OtpService,
    @inject(CONTAINER_TOKENS.utils.securityService)
    private readonly securityService: SecurityService,
    @inject(CONTAINER_TOKENS.utils.tokenService)
    private readonly tokenService: TokenServices,
    @inject(CONTAINER_TOKENS.utils.cacheProvider)
    private readonly cacheProvider: ICacheProvider,
  ) {}

  getPayload(user: HydratedDocument<IUser>, jti: string): UserPayload {
    return {
      id: user._id,
      email: user.email,
      fullName: user.fullName,
      jti,
      role: user.role!,
    };
  }

  async register(registerDto: RegisterDto) {
    const isUserExist = await this.userRepository.findByEmail(
      registerDto.email,
    );

    if (isUserExist) throw new ConflictException(userError.userAlreadyExists);

    const user = await this.userRepository.create(registerDto);

    const code = await this.otpService.generateOtp();
    await this.otpService.createOtp(
      {
        code,
        email: user?.email!,
      },
      { emailType: OtpSendEmailEnum.VERIFY_EMAIL },
    );

    return user;
  }

  async verifyAccount(verifyAccountDto: VerifyAccountDto) {
    const { email, code } = verifyAccountDto;
    const userExist = await this.userRepository.findByEmail(email);
    if (!userExist) throw new NotFoundException(userError.userNotFound);

    if (userExist.isVerified)
      throw new ConflictException(userError.emailAlreadyVerified);

    await this.verifyOtp(email, OtpPurposeEnum.EMAIL_VERIFICATION, code);

    const user = await this.userRepository.updateByEmail(email, {
      isVerified: true,
    });

    if (user) {
      await this.otpService.deleteOtpByEmail(
        user.email,
        OtpPurposeEnum.EMAIL_VERIFICATION,
      );
    }
  }

  async sendOtp(email: string) {
    if (!email) throw new BadRequestException(userError.emailRequired);

    const userExist = await this.userRepository.findByEmail(email);
    if (!userExist) throw new NotFoundException(userError.userNotFound);

    if (userExist.provider === ProviderEnum.GOOGLE) {
      throw new BadRequestException(userError.googleAccount);
    }

    const code = await this.otpService.generateOtp();

    await this.otpService.createOtp(
      { email: userExist.email, code },
      { emailType: OtpSendEmailEnum.NEW_OTP },
    );
  }

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;
    const userExist = await this.userRepository.findByEmail(email, {
      password: 1,
    });
    if (!userExist)
      throw new UnAuthorizedException(userError.invalidCredentials);

    if (userExist.isVerified === false)
      throw new ForbiddenException(userError.emailNotVerified);

    if (!password) throw new BadRequestException(userError.passwordRequired);

    if (userExist.provider === ProviderEnum.GOOGLE) {
      throw new BadRequestException(userError.googleAccount);
    }

    if (!userExist.password) {
      throw new UnAuthorizedException(userError.invalidCredentials);
    }

    const matchPassword = await this.securityService.comparePassword(
      password,
      userExist.password,
    );
    if (!matchPassword)
      throw new UnAuthorizedException(userError.invalidCredentials);

    if (userExist.twoStepVerificationEnabled) {
      const code = await this.otpService.generateOtp();
      await this.otpService.createOtp(
        { email, code },
        { emailType: OtpSendEmailEnum.TWO_STEP_VERIFICATION },
      );

      const tempToken = this.tokenService.generateToken(
        this.getPayload(userExist, generateRandomUUID()),
        TokenTypeEnum.TWO_FACTOR_TOKEN,
      );

      return { twoStepRequired: true as const, tempToken };
    }

    const jti = generateRandomUUID();
    const userPayload = this.getPayload(userExist, jti);
    const accessToken = this.tokenService.generateToken(
      userPayload,
      TokenTypeEnum.ACCESS_TOKEN,
    );

    const refreshToken = this.tokenService.generateToken(
      userPayload,
      TokenTypeEnum.REFRESH_TOKEN,
    );

    return { accessToken, refreshToken };
  }

  async rotateToken(payload: UserPayload) {
    const user = await this.userRepository.findById(payload.id);
    if (!user) throw new UnAuthorizedException(authError.unauthorized);

    await this.revokeToken(payload);

    const userPayload = this.getPayload(user, generateRandomUUID());

    return {
      accessToken: this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.ACCESS_TOKEN,
      ),
      refreshToken: this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.REFRESH_TOKEN,
      ),
    };
  }

  async verifyTwoStep(payload: UserPayload, code: string) {
    const user = await this.userRepository.findById(payload.id);
    if (!user) throw new NotFoundException(userError.userNotFound);
    if (!user.twoStepVerificationEnabled) {
      throw new BadRequestException(userError.invalidOtp);
    }

    await this.verifyOtp(
      payload.email,
      OtpPurposeEnum.TWO_FACTOR_AUTHENTICATION,
      code,
    );
    await this.otpService.deleteOtpByEmail(
      payload.email,
      OtpPurposeEnum.TWO_FACTOR_AUTHENTICATION,
    );

    const userPayload = this.getPayload(user, generateRandomUUID());
    return {
      accessToken: this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.ACCESS_TOKEN,
      ),
      refreshToken: this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.REFRESH_TOKEN,
      ),
    };
  }

  async forgotPassword(email: string) {
    const user = await this.userRepository.findByEmail(email);
    if (!user || user.provider === ProviderEnum.GOOGLE) return;

    const code = await this.otpService.generateOtp();
    await this.otpService.createOtp(
      { email: user.email, code },
      { emailType: OtpSendEmailEnum.RESET_PASSWORD },
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { email, code, password } = dto;
    await this.verifyOtp(email, OtpPurposeEnum.PASSWORD_RESET, code);

    const user = await this.userRepository.findByEmail(email, { password: 1 });
    if (!user) throw new BadRequestException(userError.invalidOtp);

    user.password = password;
    await user.save();
    await this.otpService.deleteOtpByEmail(
      email,
      OtpPurposeEnum.PASSWORD_RESET,
    );
  }

  async logInWithGoogle(idToken: string) {
    const payload = await this.securityService.verifyGoogleToken(idToken);

    if (!payload) {
      throw new UnAuthorizedException(userError.invalidGoogleToken);
    }

    if (!payload.email) {
      throw new UnAuthorizedException(userError.invalidGoogleToken);
    }

    const userExist = await this.userRepository.findByEmail(payload.email);
    const jti = generateRandomUUID();
    if (userExist) {
      const userPayload = this.getPayload(userExist, jti);
      const accessToken = this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.ACCESS_TOKEN,
      );
      const refreshToken = this.tokenService.generateToken(
        userPayload,
        TokenTypeEnum.REFRESH_TOKEN,
      );
      return {
        accessToken,
        refreshToken,
      };
    }

    const [firstName = "", lastName = ""] = payload?.name?.split(" ") ?? [];
    const createdUser = await this.userRepository.create({
      firstName,
      lastName,
      email: payload.email,
      isVerified: true,
      provider: ProviderEnum.GOOGLE,
    });
    if (!createdUser) throw new AppError("User creation failed", 500);

    const userPayload = this.getPayload(createdUser, jti);
    const accessToken = this.tokenService.generateToken(
      userPayload,
      TokenTypeEnum.ACCESS_TOKEN,
    );
    const refreshToken = this.tokenService.generateToken(
      userPayload,
      TokenTypeEnum.REFRESH_TOKEN,
    );
    return {
      accessToken,
      refreshToken,
    };
  }

  async revokeToken(payload: UserPayload) {
    if (!payload) throw new UnAuthorizedException(authError.unauthorized);
    const { id, jti, exp } = payload;

    const ttl = this.tokenService.getTokenTTL(exp as number);
    return await this.cacheProvider.set(
      userRevokeTokenKey(id as string, jti),
      jti,
      ttl,
    );
  }

  async softDelete(user: UserPayload) {
    const deletedUser = await this.userRepository.update(
      { _id: user.id },
      { deletedAt: new Date() },
    );

    if (!deletedUser) throw new NotFoundException(userError.userNotFound);

    await this.revokeToken(user);
  }

  private async verifyOtp(
    email: string,
    purpose: OtpPurposeEnum,
    code: string | number,
  ) {
    const attemptsKey = this.otpService.getAttemptsKey(purpose, email);
    const attempts = Number(await this.cacheProvider.get(attemptsKey)) || 0;

    if (attempts >= 5) {
      throw new TooManyRequestsException(
        "Too many wrong OTP attempts, request a new code later",
      );
    }

    const otp = await this.otpService.getOtpByEmail(email, purpose);
    if (!otp) throw new BadRequestException(userError.otpExpired);
    if (otp !== String(code)) {
      await this.cacheProvider.set(attemptsKey, attempts + 1, emailOTPExpiresIn);
      throw new BadRequestException(userError.invalidOtp);
    }

    await this.cacheProvider.del(attemptsKey);
  }
}

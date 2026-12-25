# برومبت: إصلاح 31 مشكلة في social-media-app-backend

إنت بتشتغل على مشروع **social-media-app-backend**: Node + Express 5 + TypeScript (ESM، وكل الـ imports فيها امتداد `.js`) + Mongoose + Redis + zod + tsyringe.

المطلوب: نفّذ الـ 31 إصلاح اللي تحت، بالترتيب من الأخطر للأقل.

## قبل ما تبدأ

1. نزّل الحزمتين: `npm i express-rate-limit helmet`
2. اقرا الخطوة كلها الأول، وبعدين نفّذها. كل خطوة فيها اسم الملف، والجزء اللي بيتغيّر، والكود اللي المفروض يتكتب.

## قواعد

- الكود اللي تحت هو اللي يتكتب بالظبط. لو مكتوب "استبدل" استبدل الجزء المذكور بس. لو مكتوب "ملف جديد" اعمل الملف. لو مكتوب "ضيف" ضيف السطور مكانها.
- استخدم `import` بالامتداد `.js` زي باقي المشروع.
- متكتبش أي سر أو مفتاح في الكود، كل حاجة من `env`.
- بعد كل خطوة شغّل `npx tsc --noEmit`. لو ظهر خطأ من خطوة سابقة، صلّحه قبل ما تكمل.
- متعملش `commit` ولا `push`.
- رد `/auth/login` بقى فيه `accessToken` بس (الـ refresh token في الكوكي httpOnly).
- الخطوات 5 و 20 و 28 بتضيف endpoints جديدة وده مقصود: `/auth/verify-2fa`، `/auth/forgot-password`، `/auth/reset-password`، `/post/feed`.

## الترتيب

| # | المشكلة | التصنيف |
| --- | --- | --- |
| 1 | GraphQL مفتوح من غير أي auth | كارثة |
| 2 | المشروع مش بيتبني من fresh clone | كارثة |
| 3 | OTP و login من غير أي حد للمحاولات | كارثة |
| 4 | كلمة السر ممكن تكون حرف واحد | كارثة |
| 5 | الـ 2FA بتقفل الحساب للأبد | كارثة |
| 6 | فشل إرسال إيميل بيقتل السيرفر | كارثة |
| 7 | تشفير رقم الموبايل مكسور | خطير |
| 8 | JWT secrets بترجع نص فاضي لو الـ env ناقص | خطير |
| 9 | rotate-token مش بيعمل rotation حقيقي | خطير |
| 10 | CORS مفتوح للكل والكوكيز مش هتشتغل | خطير |
| 11 | الـ auth مش بيتأكد إن المستخدم لسه موجود | خطير |
| 12 | مفيش حد أقصى للـ upload واسم الملف بيتكتب زي ما جاي | خطير |
| 13 | الـ error handler بيرجع 500 لكل حاجة | خطير |
| 14 | search ناقصة await فشرط الـ 404 مش بيشتغل | متوسط |
| 15 | رفع صورة البروفايل مش مستني التحديث | متوسط |
| 16 | suggestionUsers بتاخد page و limit من غير validation | متوسط |
| 17 | getPosts بيرجّع بوستاتك بس، ومفيش feed ولا pagination | متوسط |
| 18 | followers و following مصفوفات جوه document المستخدم | متوسط |
| 19 | الردود على الكومنتات مستحيلة و allowsComments مفيش حاجة بتغيّرها | متوسط |
| 20 | مفيش password reset خالص | متوسط |
| 21 | كل أنواع الـ OTP بتستخدم نفس المفتاح | متوسط |
| 22 | رسائل الخطأ بتقول مين مسجل عندك | متوسط |
| 23 | لو Redis وقع، الـ auth كله بيقع | متوسط |
| 24 | id غلط بيرجّع 500 | صغير |
| 25 | مفيش indexes على الاستعلامات اللي بتتكرر | صغير |
| 26 | راوت تجربة بيطبع الـ body | صغير |
| 27 | إعداد ioredis غلط و console.log مكان اللوجر | صغير |
| 28 | authorization middleware مكتوب ومش مستخدم | صغير |
| 29 | package.json و المستودع ناقصين حاجات أساسية | صغير |
| 30 | random.ts بتستخدم crypto من غير import | صغير |
| 31 | مفيش security headers ومعالجة JSON مكسور | صغير |

---

# الخطوات


## كارثة

### 1. GraphQL مفتوح من غير أي auth

**الملفات:** src/router.ts:14، src/modules/graphql/index.ts:38

**ليه:** الراوتر بيربط /graphql بـ router.all من غير middleware الـ auth، والـ resolvers كلها بتاخد الـ id من الـ arguments وتجيب المستخدم أو البوست أو الكومنت من الداتابيز على طول. يعني أي حد على الإنترنت يعمل POST على /graphql ويقرأ إيميلات كل المستخدمين واحد ورا التاني من غير توكن ولا حساب.

**الحل:** حط الـ auth على الـ route، وابعت المستخدم جوه الـ context، واقفل introspection في prod، وشيل email و phone من نوع المستخدم في GraphQL لأن مفيش سبب إن أي حد يقرأهم.

#### `src/router.ts`

الملف كله، بيستبدل router.all بـ router.use مع auth()

```ts
import { Router } from "express";
import authRouter from "./modules/auth/routes/auth.routes.js";
import userRouter from "./modules/user/routes/user.routes.js";
import postRouter from "./modules/post/routes/post.routes.js";
import commentRouter from "./modules/comment/routes/comment.routes.js";
import { GQLHandler } from "./modules/graphql/index.js";
import { auth } from "./middleware/auth.middleware.js";

export const router = Router();

router.use("/auth", authRouter);
router.use("/user", userRouter);
router.use("/post", postRouter);
router.use("/comment", commentRouter);
router.use("/graphql", auth(), GQLHandler);
```

#### `src/modules/graphql/index.ts`

آخر الملف، من const schema لحد export const GQLHandler

```ts
const schema = new GraphQLSchema({ query });

export const GQLHandler = createHandler({
  schema,
  context: (req) => ({ user: (req.raw as { user?: unknown }).user }),
  validationRules:
    process.env.NODE_ENV === "prod"
      ? [...specifiedRules, NoSchemaIntrospectionCustomRule]
      : specifiedRules,
});
```

#### `src/modules/graphql/index.ts`

سطر الـ import الأول

```ts
import {
  GraphQLID,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLSchema,
  NoSchemaIntrospectionCustomRule,
  specifiedRules,
} from "graphql";
```

#### `src/modules/user/graphql/user.type.ts`

fields، شيل email و phone

```ts
  fields: {
    id: { type: GraphQLID },
    firstName: { type: GraphQLString },
    lastName: { type: GraphQLString },
    profilePicture: { type: GraphQLString },
    gender: {
      type: new GraphQLEnumType({
        name: "GenderEnum",
        values: {
          MALE: { value: GenderEnum.MALE },
          FEMALE: { value: GenderEnum.FEMALE },
          OTHER: { value: GenderEnum.OTHER },
        },
      }),
    },
  },
```

### 2. المشروع مش بيتبني من fresh clone

**الملفات:** src/lib/notification/init.ts:3، .gitignore

**ليه:** الملف بيعمل import لملف firebase-serviceAccount.json من مجلد src/lib/config، والملف ده متجاهَل في .gitignore. عملت clone نضيف وشغّلت npx tsc --noEmit: بيرجع error واحد وبيوقف الـ build لأن noEmitOnError شغالة. يعني أي حد يعمل clone (أو إنت على جهاز تاني) مش هيشغّل المشروع.

**الحل:** خلي الفايربيز اختياري: اقرأ مسار الملف من env، ولو مش موجود استخدم provider فاضي بيسجّل تحذير. وأضف .env.example و README.

#### `src/lib/notification/init.ts`

الملف كله

```ts
import { existsSync, readFileSync } from "node:fs";
import type admin from "firebase-admin";
import { FirebaseProvider } from "../../pkg/notification/firebase.js";
import { NodeMailerProvider } from "../../pkg/notification/nodeMailer.js";
import { logger } from "../../pkg/log/logger.js";
import config from "../config/config.js";
import type { INotificationProvider } from "../types/interfaces/notification.interface.js";

export const nodeMailerProvider = new NodeMailerProvider({
  user: config.nodeMailer.email,
  pass: config.nodeMailer.password,
  fromName: "Social Media App",
  fromEmail: config.nodeMailer.email,
  service: "gmail",
});

const silentProvider: INotificationProvider = {
  send: async () => {
    logger.info("FCM skipped: no firebase service account file");
  },
};

function createFirebaseProvider(): INotificationProvider {
  const path = process.env.FIREBASE_SERVICE_ACCOUNT_PATH ?? "";
  if (!path || !existsSync(path)) {
    logger.info("Firebase is disabled, set FIREBASE_SERVICE_ACCOUNT_PATH to enable it");
    return silentProvider;
  }

  try {
    const serviceAccount = JSON.parse(readFileSync(path, "utf8")) as admin.ServiceAccount;
    return new FirebaseProvider(serviceAccount);
  } catch (err) {
    logger.error("Firebase init failed", {
      reason: err instanceof Error ? err.message : String(err),
    });
    return silentProvider;
  }
}

export const firebaseProvider = createFirebaseProvider();
```

#### `.env.example`

ملف جديد، انسخه لـ .dev.env واملأ القيم

```dotenv
PORT=3000
MONGO_URI=mongodb+srv://user:pass@cluster/dbname
ENCRYPTION_KEY=32-char-secret
SALT_ROUND=10
JWT_ACCESS_SECRET=change-me
JWT_ACCESS_EXPIRES_IN=900
JWT_REFRESH_SECRET=change-me-too
JWT_REFRESH_EXPIRES_IN=604800
REDIS_URL=redis://localhost:6379
EMAIL=you@gmail.com
EMAIL_PASS=app-password
S3_REGION=eu-central-1
S3_BUCKET_NAME=your-bucket
S3_ACCESS_KEY=
S3_SECRET_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
CORS_ORIGINS=http://localhost:5173
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-serviceAccount.json
```

### 3. OTP و login من غير أي حد للمحاولات

**الملفات:** src/modules/auth/services/auth.service.ts:78، src/modules/auth/routes/auth.routes.ts

**ليه:** الكود 6 أرقام وصلاحيته 5 دقايق، و /verify-account بيقبل محاولات غير محدودة، فممكن تجربة 900 ألف احتمال على إيميل حد تاني. و /send-otp و /register بيبعتوا إيميل لكل طلب من غير cooldown، و /login مفتوح لـ brute force على كلمات السر.

**الحل:** عدّاد محاولات في Redis لكل إيميل (5 محاولات وبعدها 429)، و rate limit على مسارات الـ auth. لازم تنزّل الحزمة: npm i express-rate-limit

#### `src/middleware/rateLimit.middleware.ts`

ملف جديد

```ts
import rateLimit from "express-rate-limit";

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    status: 429,
    message: "Too many attempts, try again in 15 minutes",
  },
});

export const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    status: 429,
    message: "Too many requests, try again later",
  },
});
```

#### `src/modules/auth/services/auth.service.ts`

استبدل method verifyAccount بالكامل (من سطر 78 لسطر 98)

```ts
  async verifyAccount(verifyAccountDto: VerifyAccountDto) {
    const { email, code } = verifyAccountDto;
    const attemptsKey = `OTP:Attempts:${email}`;
    const attempts = Number(await this.cacheProvider.get(attemptsKey)) || 0;

    if (attempts >= 5) {
      throw new TooManyRequestsException(
        "Too many wrong OTP attempts, request a new code later",
      );
    }

    const userExist = await this.userRepository.findByEmail(email);
    if (!userExist) throw new NotFoundException(userError.userNotFound);

    if (userExist.isVerified)
      throw new ConflictException(userError.emailAlreadyVerified);

    const otpExist = await this.otpService.getOtpByEmail(email);
    if (!otpExist) throw new BadRequestException(userError.otpExpired);

    if (otpExist !== String(code)) {
      await this.cacheProvider.set(attemptsKey, attempts + 1, emailOTPExpiresIn);
      throw new BadRequestException(userError.invalidOtp);
    }

    const user = await this.userRepository.updateByEmail(email, {
      isVerified: true,
    });

    if (user) await this.otpService.deleteOtpByEmail(user.email);
    await this.cacheProvider.del(attemptsKey);
  }
```

#### `src/modules/auth/services/auth.service.ts`

ضيف السطرين دول مع باقي الـ imports فوق

```ts
import { emailOTPExpiresIn } from "../../../lib/constants/constants.js";
```

#### `src/modules/auth/services/auth.service.ts`

ضيف TooManyRequestsException على الـ import الموجود من exception.error.js

```ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  TooManyRequestsException,
  UnAuthorizedException,
} from "../../../lib/error/exception.error.js";
```

#### `src/modules/auth/routes/auth.routes.ts`

الملف كله، فيه كمان مسار /verify-2fa بتاع المشكلة 5

```ts
import { Router } from "express";
import { auth } from "../../../middleware/auth.middleware.js";
import { TokenTypeEnum } from "../../../lib/types/enum/token.enum.js";
import container from "../../../lib/di/container.js";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import {
  loginDtoSchema,
  logInWithGoogleDtoSchema,
  registerDtoSchema,
  sendOtpDtoSchema,
  verifyAccountDtoSchema,
  verifyTwoStepDtoSchema,
} from "../dto/auth.dto.js";
import type { AuthController } from "../controllers/auth.controller.js";
import { validateDto } from "../../../middleware/validation.middleware.js";
import { authLimiter, otpLimiter } from "../../../middleware/rateLimit.middleware.js";

const authRouter = Router();
const authController = container.resolve<AuthController>(
  CONTAINER_TOKENS.controllers.authController,
);

authRouter.post("/register", otpLimiter, validateDto(registerDtoSchema, "body"), authController.register);
authRouter.patch("/verify-account", authLimiter, validateDto(verifyAccountDtoSchema, "body"), authController.verifyAccount);
authRouter.post("/send-otp", otpLimiter, validateDto(sendOtpDtoSchema), authController.sendOtp);
authRouter.post("/login", authLimiter, validateDto(loginDtoSchema, "body"), authController.login);
authRouter.post("/verify-2fa", authLimiter, auth(TokenTypeEnum.TWO_FACTOR_TOKEN), validateDto(verifyTwoStepDtoSchema, "body"), authController.verifyTwoStep);
authRouter.post("/rotate-token", auth(TokenTypeEnum.REFRESH_TOKEN), authController.rotateToken);
authRouter.post("/login-with-google", authLimiter, validateDto(logInWithGoogleDtoSchema, "body"), authController.loginWithGoogle);
authRouter.post("/revoke-token", auth(TokenTypeEnum.REFRESH_TOKEN), authController.revokeToken);
authRouter.delete("/soft-delete", auth(TokenTypeEnum.ACCESS_TOKEN), authController.softDelete);

export default authRouter;
```

### 4. كلمة السر ممكن تكون حرف واحد

**الملفات:** src/modules/auth/dto/auth.dto.ts:14 و 34

**ليه:** register و login بيستخدموا z.string().min(1)، فالحساب بيتقبل بـ "a" كلمة سر. bcrypt مش هيساعد لأن المشكلة في الـ validation قبل ما الكود يوصل له.

**الحل:** حد أدنى 8 حروف وحد أقصى 72 (bcrypt بيقطع بعد 72 بايت). سيب الـ login على min(1) عشان متقولش للمهاجم سياسة الباسورد.

#### `src/modules/auth/dto/auth.dto.ts`

استبدل emailSchema و registerDtoSchema و loginDtoSchema

```ts
const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email({ error: "Invalid email address" });

const passwordSchema = z
  .string()
  .min(8, { error: "Password must be at least 8 characters" })
  .max(72, { error: "Password cannot exceed 72 characters" });

export const registerDtoSchema = z.object({
  firstName: z.string().trim().min(3).max(20),
  lastName: z.string().trim().min(3).max(20),
  password: passwordSchema,
  gender: z.enum(GenderEnum).optional(),
  phone: phoneNumberValidate.optional(),
  email: emailSchema,
});

export const loginDtoSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "Password is required" }),
});
```

### 5. الـ 2FA بتقفل الحساب للأبد

**الملفات:** src/modules/auth/services/auth.service.ts:149، controllers/auth.controller.ts:63

**ليه:** لو twoStepVerificationEnabled بقت true، الـ login بيبعت OTP وبيرجع undefined، والكونترولر بيفسّر ده على إنه "OTP sent successfully" وخلاص. مفيش أي endpoint بيتحقق من الكود ويدّي توكن، فصاحب الحساب مش هيقدر يدخل تاني أبدًا.

**الحل:** الـ login يرجّع temp token قصير العمر (5 دقايق) نوعه 2fa_token، ويبقى فيه مسار /verify-2fa بيكمل الدخول. الـ temp token بيتبعت في هيدر Authorization، مش في كوكي.

#### `src/lib/types/enum/token.enum.ts`

الملف كله

```ts
export enum TokenTypeEnum {
  ACCESS_TOKEN = "access_token",
  REFRESH_TOKEN = "refresh_token",
  TWO_FACTOR_TOKEN = "2fa_token",
}
```

#### `src/lib/services/token.service.ts`

استبدل generateToken و getTokenExpiresIn و getTokenSecret

```ts
  generateToken(
    payload: UserPayload,
    tokenType = TokenTypeEnum.ACCESS_TOKEN,
    expiresIn = this.getTokenExpiresIn(tokenType),
  ) {
    return jwt.sign(
      {
        ...(payload as object),
        type: tokenType,
      },
      this.getTokenSecret(tokenType),
      { expiresIn },
    );
  }

  getTokenExpiresIn(tokenType = TokenTypeEnum.ACCESS_TOKEN) {
    if (tokenType === TokenTypeEnum.REFRESH_TOKEN) return config.jwt.refreshExpiresIn;
    if (tokenType === TokenTypeEnum.TWO_FACTOR_TOKEN) return 300;
    return config.jwt.accessExpiresIn;
  }

  getTokenSecret(tokenType = TokenTypeEnum.ACCESS_TOKEN) {
    return tokenType === TokenTypeEnum.REFRESH_TOKEN
      ? config.jwt.refreshSecret
      : config.jwt.accessSecret;
  }
```

#### `src/modules/auth/services/auth.service.ts`

استبدل بلوك الـ twoStepVerification جوه login (سطر 149 لـ 156)

```ts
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
```

#### `src/modules/auth/services/auth.service.ts`

ضيف الـ method دي جوه AuthService (بعد login)

```ts
  async verifyTwoStep(payload: UserPayload, code: string) {
    const otpExist = await this.otpService.getOtpByEmail(payload.email);
    if (!otpExist) throw new BadRequestException(userError.otpExpired);
    if (otpExist !== String(code)) throw new BadRequestException(userError.invalidOtp);

    await this.otpService.deleteOtpByEmail(payload.email);

    const user = await this.userRepository.findById(payload.id as string);
    if (!user) throw new NotFoundException(userError.userNotFound);

    const userPayload = this.getPayload(user, generateRandomUUID());

    return {
      accessToken: this.tokenService.generateToken(userPayload, TokenTypeEnum.ACCESS_TOKEN),
      refreshToken: this.tokenService.generateToken(userPayload, TokenTypeEnum.REFRESH_TOKEN),
    };
  }
```

#### `src/modules/auth/controllers/auth.controller.ts`

استبدل بلوك const tokens = await this.authService.login(...) لآخر الـ try

```ts
      const result = await this.authService.login(req.body);

      if ("twoStepRequired" in result) {
        successResponse({
          res,
          message: "OTP sent successfully",
          data: { twoStepRequired: true, tempToken: result.tempToken },
        });
        return;
      }

      this.tokenService.saveTokenInCookie(res, result.accessToken, TokenTypeEnum.ACCESS_TOKEN);
      this.tokenService.saveTokenInCookie(res, result.refreshToken, TokenTypeEnum.REFRESH_TOKEN);

      successResponse({
        res,
        message: "user login successfully",
        data: { accessToken: result.accessToken },
      });
```

#### `src/modules/auth/controllers/auth.controller.ts`

ضيف الـ handler دي جوه AuthController (بعد login)

```ts
  verifyTwoStep = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokens = await this.authService.verifyTwoStep(
        req.user as UserPayload,
        req.body.code,
      );

      this.tokenService.saveTokenInCookie(res, tokens.accessToken, TokenTypeEnum.ACCESS_TOKEN);
      this.tokenService.saveTokenInCookie(res, tokens.refreshToken, TokenTypeEnum.REFRESH_TOKEN);

      successResponse({ res, status: 200, data: { accessToken: tokens.accessToken } });
    } catch (err) {
      next(err);
    }
  };
```

#### `src/modules/auth/dto/auth.dto.ts`

ضيف في آخر الملف

```ts
export const verifyTwoStepDtoSchema = z
  .object({
    code: z
      .union([
        z.string().trim().regex(/^\d{6}$/, { error: "Invalid OTP" }),
        z.number().int().min(100000).max(999999).transform(String),
      ]),
  })
  .strict();

export type VerifyTwoStepDto = z.infer<typeof verifyTwoStepDtoSchema>;
```

### 6. فشل إرسال إيميل بيقتل السيرفر

**الملفات:** src/lib/notification/mail.ts:12، src/server.ts

**ليه:** الـ listener async من غير catch. لو SMTP رفض (باسورد غلط، حد الإرسال اليومي خلص)، الـ promise بيترفض من غير حد يمسكه، وNode بيموت العملية على unhandledRejection. يعني مشكلة إيميل واحدة توقع الـ API كله، وكل الطلبات اللي بتستنى الرد كمان.

**الحل:** امسك الخطأ وسجّله، وأضف handlers على مستوى العملية عشان تشوف المشكلة بدل ما السيرفر يقع.

#### `src/lib/notification/mail.ts`

الملف كله

```ts
import { EventEmitter } from "node:events";
import { logger } from "../../pkg/log/logger.js";
import { nodeMailerProvider } from "./init.js";

interface ISendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmailEvent = new EventEmitter();

sendEmailEvent.on("send-email", ({ to, subject, html }: ISendEmailOptions) => {
  void nodeMailerProvider.send(to, subject, html).catch((err) => {
    logger.error("Email send failed", {
      to,
      reason: err instanceof Error ? err.message : String(err),
    });
  });
});
```

#### `src/server.ts`

ضيف في آخر الملف

```ts
process.on("unhandledRejection", (reason) => {
  logger.error("unhandledRejection", {
    reason: reason instanceof Error ? reason.message : String(reason),
  });
});

process.on("uncaughtException", (err) => {
  logger.error("uncaughtException", { message: err.message, stack: err.stack });
});
```


## خطير

### 7. تشفير رقم الموبايل مكسور

**الملفات:** src/DB/model/user.model.ts:119 و 130، src/lib/repository/repository.ts:23

**ليه:** الشفّر بيحصل في pre("save") بس، وكل التحديثات في المشروع بتمر على findOneAndUpdate جوه Repository.update اللي مش بيشغّل document middleware، فالموبايل الجديد بيتخزن plaintext. والـ decrypt hook شغال على find و findOne بس، فبعض الـ endpoints بترجع مشفّر وبعضها plaintext لنفس المستخدم، ومفيش طريقة تفرّق بينهم.

**الحل:** غطّي مسار التحديث بـ pre hook على findOneAndUpdate و updateOne، ووسّع الـ decrypt على findOneAndUpdate كمان. (findById بيروح لـ findOne جوه Mongoose، فهو مغطى.)

#### `src/DB/model/user.model.ts`

استبدل الـ pre("save") والـ post hook بالكامل

```ts
userSchema.pre("save", async function () {
  if (this.isModified("password"))
    this.password = await securityService.hashPassword(this.password!);

  if (this.isModified("phone") && this.phone)
    this.phone = securityService.encrypt(this.phone);
});

userSchema.pre(
  ["findOneAndUpdate", "updateOne"],
  function (this: mongoose.Query<unknown, IUser>) {
    const update = this.getUpdate() as Record<string, unknown> | null;
    if (!update) return;

    const target = ((update.$set ?? update) as Record<string, unknown>);
    const phone = target.phone;
    if (typeof phone === "string" && phone) {
      target.phone = securityService.encrypt(phone);
    }
  },
);

type UserDoc = HydratedDocument<IUser>;

const decryptPhone = (doc: UserDoc) => {
  if (doc.phone) doc.phone = securityService.decrypt(doc.phone);
};

userSchema.post(
  ["findOne", "find", "findOneAndUpdate"],
  function (result: UserDoc | UserDoc[] | null) {
    if (!result) return;
    if (Array.isArray(result)) result.forEach(decryptPhone);
    else decryptPhone(result);
  },
);
```

#### `src/DB/model/user.model.ts`

ضيف على سطر الـ import من mongoose فوق

```ts
import mongoose, { Types, type HydratedDocument } from "mongoose";
```

#### `scripts/encrypt-phones.ts`

ملف جديد، بيصلّح الصفوف القديمة اللي اتخزنت plaintext. شغّله مرة واحدة: npx tsx scripts/encrypt-phones.ts

```ts
import mongoose from "mongoose";
import config from "../src/lib/config/config.js";
import securityService from "../src/lib/services/security.service.js";

await mongoose.connect(config.mongoose.uri);

const users = mongoose.connection.collection("users");
const cursor = users.find({ phone: { $exists: true, $ne: null } });

let fixed = 0;
for await (const user of cursor) {
  const phone = String(user.phone ?? "");
  if (!phone) continue;

  let plain = "";
  try {
    plain = securityService.decrypt(phone);
  } catch {
    plain = "";
  }

  // A value that does not decrypt is still plaintext.
  if (!plain && /^\+?\d{8,15}$/.test(phone)) {
    await users.updateOne(
      { _id: user._id },
      { $set: { phone: securityService.encrypt(phone) } },
    );
    fixed += 1;
  }
}

console.log("encrypted phones:", fixed);
await mongoose.disconnect();
```

### 8. JWT secrets بترجع نص فاضي لو الـ env ناقص

**الملفات:** src/lib/config/config.ts:15 و 17

**ليه:** كل الأسرار مكتوبة process.env.X || "". لو NODE_ENV مش متظبط، اسم الملف بيبقى .undefined.env و dotenv بيسكت، وكل التوكنات بتتوقّع بمفتاح فاضي، وأي حد يعرف ده يقدر يزوّر توكن. والسيرفر بيقوم عادي من غير ما يشتكي.

**الحل:** خلّي الإعدادات ترفض تقوم من غير الأسرار، وافشل بسرعة وقت البوت بدل ما تفشل بصمت في الإنتاج.

#### `src/lib/config/config.ts`

الملف كله

```ts
import dotenv from "dotenv";

dotenv.config({ path: [`.${process.env.NODE_ENV}.env`] });

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function numberEnv(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const config = {
  port: numberEnv("PORT", 3000),
  mongoose: {
    uri: required("MONGO_URI"),
  },
  encryption: {
    key: required("ENCRYPTION_KEY"),
    saltRound: numberEnv("SALT_ROUND", 10),
  },
  jwt: {
    accessSecret: required("JWT_ACCESS_SECRET"),
    accessExpiresIn: numberEnv("JWT_ACCESS_EXPIRES_IN", 900),
    refreshSecret: required("JWT_REFRESH_SECRET"),
    refreshExpiresIn: numberEnv("JWT_REFRESH_EXPIRES_IN", 604800),
  },
  redis: {
    url: required("REDIS_URL"),
  },
  nodeMailer: {
    email: required("EMAIL"),
    password: required("EMAIL_PASS"),
  },
  aws: {
    s3Region: required("S3_REGION"),
    s3BucketName: required("S3_BUCKET_NAME"),
    s3AccessKey: required("S3_ACCESS_KEY"),
    s3SecretKey: required("S3_SECRET_KEY"),
  },
  google: {
    clientId: required("GOOGLE_CLIENT_ID"),
    clientSecret: required("GOOGLE_CLIENT_SECRET"),
  },
  cors: {
    origins: (process.env.CORS_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  },
};

export default config;
```

### 9. rotate-token مش بيعمل rotation حقيقي

**الملفات:** src/modules/auth/services/auth.service.ts:173

**ليه:** الـ method بتاخد نفس الـ payload وتعيد توقيعه بنفس الـ jti، والـ refresh token القديم بيفضل صالح، والصلاحية بتتحسب من الوقت المتبقي فبتتمدد كل مرة. يعني توكن مسروق يفضل شغال للأبد، ومش بيتأكد حتى إن المستخدم لسه موجود.

**الحل:** اعمل jti جديد، وألغي التوكن القديم قبل ما تصدر الجديد، وتأكد إن المستخدم موجود.

#### `src/modules/auth/services/auth.service.ts`

استبدل method rotateToken بالكامل

```ts
  async rotateToken(payload: UserPayload) {
    const user = await this.userRepository.findById(payload.id as string);
    if (!user) throw new UnAuthorizedException(authError.unauthorized);

    // Revoke the refresh token that was just used.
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
```

### 10. CORS مفتوح للكل والكوكيز مش هتشتغل

**الملفات:** src/app.ts:15

**ليه:** origin: "*" معناها أي موقع يقدر ينادي الـ API، ومع الكوكيز المتصفح بيرفض الوضع ده أصلًا لأن credentials محتاجة origin صريح، فالمصادقة بالكوكي من فرونت مختلف مش هتشتغل. وكمان الـ refresh token راجع في الـ body كمان، يعني أي XSS ياخده.

**الحل:** حدد الأصول المسموحة من env مع credentials: true، وشيل الـ refresh token من رد الـ login (الكوكي httpOnly كفاية). الملف ده كمان بيشيل راوت التجربة app.post("/") وبيضيف helmet.

#### `src/app.ts`

الملف كله، ده بيغطي كمان المشاكل 26 و 31

```ts
import "reflect-metadata";
import "./lib/config/config.js";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { router } from "./router.js";
import errorMiddleWare from "./middleware/error.middleware.js";
import dbConnection from "./DB/connection.db.js";
import { notFoundHandler } from "./middleware/notFound.middleware.js";
import config from "./lib/config/config.js";

export async function createApp() {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());
  app.use(
    cors({
      origin: config.cors.origins.length > 0 ? config.cors.origins : false,
      credentials: true,
    }),
  );

  await dbConnection();

  app.use("/api", router);

  app.use(notFoundHandler);
  app.use(errorMiddleWare);

  return app;
}
```

#### `src/modules/auth/controllers/auth.controller.ts`

جوه login، شيل refreshToken من الـ data (التوكن موجود في الكوكي)

```ts
      successResponse({
        res,
        message: "user login successfully",
        data: { accessToken: result.accessToken },
      });
```

### 11. الـ auth مش بيتأكد إن المستخدم لسه موجود

**الملفات:** src/middleware/auth.middleware.ts:24

**ليه:** الـ middleware بيتحقق من التوقيع والـ jti وبس. مستخدم اتعمل عليه soft delete بيفضل يستخدم الـ access token بتاعه لحد ما ينتهي، و softDelete بيلغي الـ refresh token الحالي بس، فباقي الجلسات بتفضل شغالة.

**الحل:** اتأكد إن المستخدم موجود ومش ممسوح جوه الـ middleware. ده بيضيف قراءة داتابيز لكل طلب، كاش 60 ثانية في Redis لاحقًا لو الأداء مهم. بعد التعديل ده، اليوزر الممسوح بيتقفل فورًا لأن كل التوكنات بقت بتمر على نفس الفحص.

#### `src/middleware/auth.middleware.ts`

الملف كله

```ts
import type { Request, Response, NextFunction } from "express";
import { container } from "tsyringe";
import { TokenTypeEnum } from "../lib/types/enum/token.enum.js";
import tokenServices from "../lib/services/token.service.js";
import authError from "../modules/auth/errors/auth.error.js";
import { userRevokeTokenKey } from "../utils/cache/userRevokeTokenKey.js";
import cacheClient from "../lib/cache/init.js";
import {
  NotFoundException,
  UnAuthorizedException,
} from "../lib/error/exception.error.js";
import { CONTAINER_TOKENS } from "../lib/constants/di-tokens.constants.js";
import type { UserRepository } from "../modules/user/repositories/user.repo.js";

export function auth(tokenType: TokenTypeEnum = TokenTypeEnum.ACCESS_TOKEN) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token =
        req.cookies?.[tokenType] || req.headers?.authorization?.split(" ")[1];

      if (!token) {
        return next(new UnAuthorizedException(authError.unauthorized));
      }

      const secret = tokenServices.getTokenSecret(tokenType);
      const payload = tokenServices.verifyToken(token, secret, tokenType);

      if (!payload.id) {
        return next(new NotFoundException(authError.idNotFound));
      }

      const jtiExistInCache = await cacheClient.exists(
        userRevokeTokenKey(payload.id as string, payload.jti),
      );

      if (jtiExistInCache) {
        return next(new UnAuthorizedException(authError.tokenRevoked));
      }

      // A temp 2FA token belongs to a user who has not logged in yet.
      if (tokenType !== TokenTypeEnum.TWO_FACTOR_TOKEN) {
        const userRepository = container.resolve<UserRepository>(
          CONTAINER_TOKENS.repositories.userRepository,
        );
        const user = await userRepository.findById(payload.id as string);
        if (!user) return next(new UnAuthorizedException(authError.unauthorized));
      }

      req.user = payload;
      next();
    } catch (err) {
      next(err);
    }
  };
}
```

### 12. مفيش حد أقصى للـ upload واسم الملف بيتكتب زي ما جاي

**الملفات:** src/lib/media/multer.ts:7، src/pkg/cloud/s3.cloud.ts:37

**ليه:** الـ multer شغال بـ memoryStorage من غير limits، فأي حد يرفع ملف 2 جيجا وهياكل الـ RAM بتاعت السيرفر. وكمان الـ S3 key بيستخدم file.originalname، فمستخدمين مختلفين بنفس الاسم بيكتبوا فوق بعض، والاسم نفسه جاي من العميل.

**الحل:** حد أقصى 5 ميجا وملف واحد، واسم عشوائي في S3 مع امتداد متفلتر.

#### `src/lib/media/multer.ts`

استبدل جسم uploadFile

```ts
export function uploadFile(allowedTypes: string | string[]) {
  allowedTypes = Array.isArray(allowedTypes) ? allowedTypes : [allowedTypes];

  return multer({
    storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!allowedTypes.includes(file.mimetype)) {
        return cb(
          new AppError(`Only ${allowedTypes.join(", ")} files are allowed`, 400) as unknown as null,
          false,
        );
      }
      cb(null, true);
    },
  });
}
```

#### `src/pkg/cloud/s3.cloud.ts`

استبدل method uploadFile

```ts
  async uploadFile(file: Express.Multer.File, path: string): Promise<string> {
    const ext = extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, "");
    const key = `${path}/${randomUUID()}${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Body: file.buffer,
      ContentType: file.mimetype,
      Key: key,
    });

    await this.client.send(command);
    return key;
  }
```

#### `src/pkg/cloud/s3.cloud.ts`

ضيف فوق مع الـ imports

```ts
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
```

### 13. الـ error handler بيرجع 500 لكل حاجة

**الملفات:** src/middleware/error.middleware.ts:12

**ليه:** أي خطأ مش AppError بيرجع 500 "Internal server error": إيميل مكرر (11000) بيسقط بسبب سباق، و ValidationError من Mongoose، وملف كبير من multer، و JSON مكسور في الـ body. النتيجة إن العميل مش عارف غلطته، وإنت مش شايف السبب في الرد.

**الحل:** حوّل أخطاء Mongoose و multer و JSON لأكوادها الصح قبل ما ترجع 500.

#### `src/middleware/error.middleware.ts`

الملف كله

```ts
import type { Request, Response, NextFunction } from "express";
import { logger } from "../pkg/log/logger.js";

type HandledError = Error & {
  statusCode?: number;
  isOperational?: boolean;
  code?: number | string;
  keyValue?: Record<string, unknown>;
  path?: string;
  type?: string;
};

export default function errorMiddleWare(
  err: HandledError,
  req: Request,
  res: Response,
  next: NextFunction,
) {
  logger.error(err.message, { stack: err.stack, path: req.originalUrl });

  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err.name === "CastError") {
    return res
      .status(400)
      .json({ success: false, message: `Invalid value for ${err.path ?? "field"}` });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? "field";
    return res
      .status(409)
      .json({ success: false, message: `${field} already exists` });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({ success: false, message: "Invalid JSON body" });
  }

  if (err.isOperational && err.statusCode) {
    return res
      .status(err.statusCode)
      .json({ success: false, message: err.message });
  }

  return res.status(500).json({ success: false, message: "Internal server error" });
}
```


## متوسط

### 14. search ناقصة await فشرط الـ 404 مش بيشتغل

**الملفات:** src/modules/user/services/user.service.ts:89

**ليه:** const user = this.userRepository.findById(...) من غير await، فالـ user دايمًا promise و if (!user) مش هتشتغل أبدًا. النتيجة إن الرد بيرجع Promise معلّق مش مستخدم، ومفيش 404 لو الـ id مش موجود. وكمان الـ projection بيرجّع إيميل أي مستخدم لأي مستخدم مسجل.

**الحل:** ضيف await، وشيل الإيميل من الـ projection، وارجع المستخدم نفسه.

#### `src/modules/user/services/user.service.ts`

استبدل method search بالكامل

```ts
  async search(userId: string) {
    const user = await this.userRepository.findById(userId, {
      firstName: 1,
      lastName: 1,
      profilePicture: 1,
    });

    if (!user) throw new NotFoundException(userError.userNotFound);

    return user;
  }
```

### 15. رفع صورة البروفايل مش مستني التحديث

**الملفات:** src/modules/user/services/user.service.ts:37

**ليه:** this.userRepository.update(...) من غير await، فلو التحديث فشل مفيش error بيرجع للعميل والصورة بتفضل مرفوعة في S3 من غير ما تتربط بالمستخدم. والصورة القديمة بتفضل في الـ bucket للأبد.

**الحل:** استنى التحديث، وامسح الصورة القديمة بعد ما الجديدة تنجح.

#### `src/modules/user/services/user.service.ts`

استبدل method uploadProfilePicture

```ts
  uploadProfilePicture = async (
    uploadProfilePictureDto: UploadProfilePictureDto,
  ) => {
    const { file, userId } = uploadProfilePictureDto;

    const user = await this.userRepository.findById(userId);
    if (!user) throw new NotFoundException(userError.userNotFound);

    const oldPicture = user.profilePicture;
    const key = await this.cloudProvider.uploadFile(file, `/users/${userId}`);

    const updated = await this.userRepository.update(
      { _id: userId },
      { profilePicture: key },
    );
    if (!updated) throw new NotFoundException(userError.userNotFound);

    if (oldPicture && oldPicture !== key) {
      await this.cloudProvider.deleteFile(oldPicture);
    }

    return updated;
  };
```

### 16. suggestionUsers بتاخد page و limit من غير validation

**الملفات:** src/modules/user/controllers/user.controller.ts:104، services/user.service.ts:102

**ليه:** Number(undefined) = NaN، فطلب /user/suggestion من غير باراميترز بيوصل skip = NaN للداتابيز. و limit مفتوح، فأي حد يطلب limit=100000 ويسحب كل المستخدمين. وكمان فيه console.log سايبة في الـ service.

**الحل:** اعمل dto للـ query، وسّع validateDto تقبل "query"، وشيل الـ console.log.

#### `src/lib/validation/pagination.dto.ts`

ملف جديد

```ts
import { z } from "zod";

export const paginationDtoSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type PaginationDto = z.infer<typeof paginationDtoSchema>;
```

#### `src/middleware/validation.middleware.ts`

سطر type SourceTpe

```ts
type SourceTpe = "body" | "params" | "query";
```

#### `src/modules/user/routes/user.routes.ts`

استبدل سطر /suggestion

```ts
userRouter.get(
  "/suggestion",
  auth(),
  validateDto(paginationDtoSchema, "query"),
  userController.suggestionUsers,
);
```

#### `src/modules/user/routes/user.routes.ts`

ضيف على الـ import بتاع الـ dto

```ts
import { paginationDtoSchema } from "../../../lib/validation/pagination.dto.js";
```

#### `src/modules/user/controllers/user.controller.ts`

استبدل method suggestionUsers

```ts
  suggestionUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query as unknown as {
        page: number;
        limit: number;
      };
      const users = await this.userService.suggestionUsers(
        req.user?.id as string,
        page,
        limit,
      );

      successResponse({ res, data: users });
    } catch (err) {
      next(err);
    }
  };
```

#### `src/modules/user/services/user.service.ts`

استبدل method suggestionUsers، شيل console.log

```ts
  async suggestionUsers(userId: string, page = 1, limit = 10) {
    return this.userRepository.getSuggestion(userId, page, limit);
  }
```

### 17. getPosts بيرجّع بوستاتك بس، ومفيش feed ولا pagination

**الملفات:** src/modules/post/repositories/post.repo.ts:13

**ليه:** listActive بيفلتر على userId بتاع صاحب التوكن، يعني الـ endpoint اللي اسمه GET /post بيرجّع بوستاتك إنت لوحدك. مشروع social media من غير feed للـ following، ومفيش pagination فأول ما الداتا تكبر الرد هيكبر معاها.

**الحل:** feed من الـ following + نفس المستخدم، مع page و limit. راوت /feed لازم يتعرّف قبل /:postId.

#### `src/modules/post/repositories/post.repo.ts`

استبدل listActive بالكامل

```ts
  listByUser(userId: string, page = 1, limit = 10) {
    return Post.find({ userId, isDeleted: false })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
  }

  async listFeed(userId: string, page = 1, limit = 10) {
    const me = await User.findById(userId).select("following");
    const following = (me?.following ?? []) as Types.ObjectId[];

    return Post.find({
      userId: { $in: [...following, userId] },
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);
  }
```

#### `src/modules/post/repositories/post.repo.ts`

ضيف على الـ imports

```ts
import User from "../../../DB/model/user.model.js";
```

#### `src/modules/post/services/post.service.ts`

استبدل list

```ts
  list = async (userId: string, page = 1, limit = 10) =>
    this.postRepository.listFeed(userId, page, limit);

  listMine = async (userId: string, page = 1, limit = 10) =>
    this.postRepository.listByUser(userId, page, limit);
```

#### `src/modules/post/routes/post.routes.ts`

استبدل سطر postRouter.get("/") وضيف /feed قبله

```ts
postRouter.get("/", auth(), validateDto(paginationDtoSchema, "query"), postController.getPosts);
postRouter.get("/feed", auth(), validateDto(paginationDtoSchema, "query"), postController.getFeed);
```

#### `src/modules/post/routes/post.routes.ts`

ضيف على الـ imports

```ts
import { paginationDtoSchema } from "../../../lib/validation/pagination.dto.js";
```

#### `src/modules/post/controllers/post.controller.ts`

استبدل getPosts وضيف getFeed

```ts
  getPosts = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const posts = await this.postService.listMine(req.user?.id as string, page, limit);
      successResponse({ res, data: posts, status: 200 });
    } catch (err) {
      next(err);
    }
  };

  getFeed = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page, limit } = req.query as unknown as { page: number; limit: number };
      const posts = await this.postService.list(req.user?.id as string, page, limit);
      successResponse({ res, data: posts, status: 200 });
    } catch (err) {
      next(err);
    }
  };
```

### 18. followers و following مصفوفات جوه document المستخدم

**الملفات:** src/DB/model/user.model.ts:73 و 78

**ليه:** كل متابع بيتخزن جوه document المستخدم. حساب بمية ألف متابع بيعدي حد الـ 16 ميجا بتاع MongoDB، وكل تحديث بيعيد كتابة المصفوفة كلها. ده أسرع طريقة تكسر الحساب الأشهر عندك.

**الحل:** collection منفصلة للـ Follow بـ index فريد، وبعد ما تعمل migration امسح المصفوفتين من user.model.

#### `src/DB/model/follow.model.ts`

ملف جديد

```ts
import mongoose, { Types } from "mongoose";

const followSchema = new mongoose.Schema(
  {
    follower: { type: Types.ObjectId, ref: "User", required: true },
    following: { type: Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

followSchema.index({ follower: 1, following: 1 }, { unique: true });
followSchema.index({ following: 1 });

const Follow =
  (mongoose.models.Follow as mongoose.Model<unknown>) ||
  mongoose.model("Follow", followSchema);

export default Follow;
```

#### `src/modules/user/repositories/user.repo.ts`

استبدل addFollow و removeFollow

```ts
  async addFollow(currentUserId: string, targetUserId: string) {
    await Follow.updateOne(
      { follower: currentUserId, following: targetUserId },
      { $setOnInsert: { follower: currentUserId, following: targetUserId } },
      { upsert: true },
    );
  }

  async removeFollow(currentUserId: string, targetUserId: string) {
    await Follow.deleteOne({
      follower: currentUserId,
      following: targetUserId,
    });
  }

  async followingIds(userId: string) {
    const rows = await Follow.find({ follower: userId }).select("following");
    return rows.map((row) => row.following);
  }
```

#### `src/modules/user/repositories/user.repo.ts`

ضيف على الـ imports

```ts
import Follow from "../../../DB/model/follow.model.js";
```

#### `src/modules/post/repositories/post.repo.ts`

بدّل قراءة following في listFeed بالـ collection الجديدة

```ts
    const following = await Follow.find({ follower: userId }).select("following");
    const ids = following.map((row) => row.following);
```

### 19. الردود على الكومنتات مستحيلة و allowsComments مفيش حاجة بتغيّرها

**الملفات:** src/modules/comment/dto/comment.dto.ts:11، src/modules/post/dto/post.dto.ts:16

**ليه:** الموديل فيه parentId والـ GraphQL بيعرضه، بس createCommentDtoSchema فيه content بس و strict، فأي parentId بيتبعت بيترفض. ونفس الحكاية في allowsComments: موجود في الموديل وبيتحقق منه وقت الكومنت، ومفيش endpoint بيغيّره.

**الحل:** ضيف parentId اختياري في الكومنت (مع التأكد إنه كومنت على نفس البوست)، و allowsComments في تحديث البوست.

#### `src/modules/comment/dto/comment.dto.ts`

استبدل createCommentDtoSchema

```ts
export const createCommentDtoSchema = z
  .object({
    content: commentContentSchema,
    parentId: objectIdValidate.optional(),
  })
  .strict();
```

#### `src/modules/post/dto/post.dto.ts`

استبدل updatePostDtoSchema

```ts
export const updatePostDtoSchema = z
  .object({
    content: postContentSchema.optional(),
    allowsComments: z.boolean().optional(),
  })
  .strict();
```

#### `src/modules/comment/services/comment.service.ts`

جوه create، ضيف التحقق من parentId قبل commentRepository.create

```ts
    if (createCommentDto.parentId) {
      const parent = await this.getActiveComment(createCommentDto.parentId);
      if (parent.postId.toString() !== postId) {
        throw new BadRequestException("Parent comment belongs to another post");
      }
    }
```

#### `src/modules/post/services/post.service.ts`

جوه update، ضيف allowsComments

```ts
    if (updatePostDto.allowsComments !== undefined) {
      updateData.allowsComments = updatePostDto.allowsComments;
    }
```

### 20. مفيش password reset خالص

**الملفات:** src/utils/email/get-email-template.ts:10، src/modules/auth/routes/auth.routes.ts

**ليه:** الـ template بتاع resetPassword موجود والـ enum موجود، بس مفيش route ولا service بيستخدموا. أي مستخدم ينسى الباسورد مش قادر يرجع حسابه، وده هيكل مشكلة حقيقية أول ما يبقى عندك مستخدمين.

**الحل:** أضف forgot-password (بيبعت كود) و reset-password (بيغيّر الباسورد). الرد واحد سواء الإيميل موجود أو لا، عشان متكشفش المستخدمين.

#### `src/modules/auth/services/auth.service.ts`

ضيف الـ methods دي جوه AuthService

```ts
  async forgotPassword(email: string) {
    const userExist = await this.userRepository.findByEmail(email);
    if (!userExist) return;
    if (userExist.provider === ProviderEnum.GOOGLE) return;

    const code = await this.otpService.generateOtp();
    await this.otpService.createOtp(
      { email: userExist.email, code },
      { emailType: OtpSendEmailEnum.RESET_PASSWORD },
    );
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { email, code, password } = dto;

    const otpExist = await this.otpService.getOtpByEmail(email);
    if (!otpExist) throw new BadRequestException(userError.otpExpired);
    if (otpExist !== String(code)) throw new BadRequestException(userError.invalidOtp);

    const user = await this.userRepository.findByEmail(email, { password: 1 });
    if (!user) throw new BadRequestException(userError.invalidOtp);

    user.password = password;
    await user.save();

    await this.otpService.deleteOtpByEmail(email);
  }
```

#### `src/modules/auth/dto/auth.dto.ts`

ضيف في آخر الملف

```ts
export const forgotPasswordDtoSchema = z.object({ email: emailSchema }).strict();

export const resetPasswordDtoSchema = z
  .object({
    email: emailSchema,
    code: z
      .union([
        z.string().trim().regex(/^\d{6}$/, { error: "Invalid OTP" }),
        z.number().int().min(100000).max(999999).transform(String),
      ]),
    password: passwordSchema,
  })
  .strict();

export type ResetPasswordDto = z.infer<typeof resetPasswordDtoSchema>;
```

#### `src/modules/auth/controllers/auth.controller.ts`

ضيف الـ handlers دي جوه AuthController

```ts
  forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.authService.forgotPassword(req.body.email);
      successResponse({ res, message: "If the email exists, a code was sent" });
    } catch (err) {
      next(err);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.authService.resetPassword(req.body);
      successResponse({ res, message: "Password updated successfully" });
    } catch (err) {
      next(err);
    }
  };
```

#### `src/modules/auth/routes/auth.routes.ts`

ضيف السطرين دول بعد راوت /send-otp

```ts
authRouter.post("/forgot-password", otpLimiter, validateDto(forgotPasswordDtoSchema, "body"), authController.forgotPassword);
authRouter.patch("/reset-password", authLimiter, validateDto(resetPasswordDtoSchema, "body"), authController.resetPassword);
```

#### `src/modules/auth/routes/auth.routes.ts`

ضيف على الـ import بتاع الـ dtos

```ts
  forgotPasswordDtoSchema,
  resetPasswordDtoSchema,
```

### 21. كل أنواع الـ OTP بتستخدم نفس المفتاح

**الملفات:** src/lib/services/otp.service.ts:51

**ليه:** getOtpKey بيرجّع OTP:VerifyEmail:<email> مهما كان نوع الإيميل. يعني كود تفعيل الحساب وكود الـ 2FA وكود استعادة الباسورد بيكتبوا فوق بعض، فطلب كود جديد بيلغي كود لسه العميل مستنيه.

**الحل:** خلي المفتاح فيه الغرض، وبعت الغرض مع كل نداء.

#### `src/lib/services/otp.service.ts`

استبدل getOtpKey والـ methods اللي بتستدعيها

```ts
  async getOtpByEmail(email: string, purpose = "verify-email") {
    return cacheClient.get(this.getOtpKey(email, purpose));
  }

  async deleteOtpByEmail(email: string, purpose = "verify-email") {
    return cacheClient.del(this.getOtpKey(email, purpose));
  }

  private getOtpKey(email: string, purpose: string) {
    return `OTP:${purpose}:${email}`;
  }
```

#### `src/lib/services/otp.service.ts`

جوه createOtp، استخدم الغرض في المفتاح

```ts
    const purpose =
      emailType === OtpSendEmailEnum.TWO_STEP_VERIFICATION
        ? "2fa"
        : emailType === OtpSendEmailEnum.RESET_PASSWORD
          ? "reset-password"
          : "verify-email";

    const result = await cacheClient.set(
      this.getOtpKey(email, purpose),
      code,
      ttl,
    );
```

#### `src/modules/auth/services/auth.service.ts`

في verifyTwoStep اللي عملتها في المشكلة 5، مرّر الغرض

```ts
    const otpExist = await this.otpService.getOtpByEmail(payload.email, "2fa");
```

#### `src/modules/auth/services/auth.service.ts`

في resetPassword اللي عملتها في المشكلة 20، مرّر الغرض

```ts
    const otpExist = await this.otpService.getOtpByEmail(email, "reset-password");
```

### 22. رسائل الخطأ بتقول مين مسجل عندك

**الملفات:** src/modules/auth/services/auth.service.ts:123 و 143

**ليه:** الـ login بيرجّع "User not found" مرة و "Incorrect password" مرة، والتسجيل بيرجّع 409 لو الإيميل موجود. ده بيخلي أي حد يبني قائمة بإيميلات مستخدمينك من غير ما يدخل حساب واحد.

**الحل:** رسالة واحدة للـ login في الحالتين، وخلي رسالة "الإيميل مش متفعل" هي الاستثناء الوحيد لأنها مفيدة للمستخدم.

#### `src/modules/auth/services/auth.service.ts`

جوه login، استبدل أول سطرين وبند الباسورد الغلط

```ts
    const userExist = await this.userRepository.findByEmail(email, {
      password: 1,
    });
    if (!userExist) throw new UnAuthorizedException(userError.invalidCredentials);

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
```

### 23. لو Redis وقع، الـ auth كله بيقع

**الملفات:** src/middleware/auth.middleware.ts:32، src/pkg/cache/redis.ts:11

**ليه:** كل طلب محمي بينده cacheClient.exists عشان يتأكد إن التوكن مش ملغي. لو Redis وقع، النداء بيرمي استثناء، وكل طلب محمي بيرجع 500. الـ cache بقى نقطة فشل واحدة لكل الـ API.

**الحل:** امسك فشل الـ cache وارجع 503 واضحة بدل 500، وسجّل الحالة. ده داخل auth.middleware.ts بعد تعديل المشكلة 11.

#### `src/middleware/auth.middleware.ts`

استبدل بلوك cacheClient.exists

```ts
      let jtiRevoked = false;
      try {
        jtiRevoked =
          (await cacheClient.exists(
            userRevokeTokenKey(payload.id as string, payload.jti),
          )) > 0;
      } catch (err) {
        logger.error("Redis unavailable during token check", {
          reason: err instanceof Error ? err.message : String(err),
        });
        return next(new AppError("Auth service unavailable, try again", 503));
      }

      if (jtiRevoked) {
        return next(new UnAuthorizedException(authError.tokenRevoked));
      }
```

#### `src/middleware/auth.middleware.ts`

ضيف على الـ imports

```ts
import AppError from "../pkg/error/error.js";
import { logger } from "../pkg/log/logger.js";
```


## صغير

### 24. id غلط بيرجّع 500

**الملفات:** src/lib/repository/repository.ts:31

**ليه:** findById بيرمي AppError("Invalid object id", 500) لو الـ id مش ObjectId صالح. ده خطأ في الطلب من العميل مش خطأ في السيرفر، والـ 500 بيخليك تدور في اللوجات على مشكلة مش موجودة.

**الحل:** خليها 400، وده بيشتغل مع أي مكان بينده الـ repository.

#### `src/lib/repository/repository.ts`

استبدل method findById

```ts
  async findById(
    id: Types.ObjectId | string,
    projection?: ProjectionType<T> | null,
  ): Promise<HydratedDocument<T> | null> {
    if (!isValidObjectId(id)) {
      throw new AppError("Invalid object id", 400);
    }
    return this.model.findById(id, projection);
  }
```

### 25. مفيش indexes على الاستعلامات اللي بتتكرر

**الملفات:** src/DB/model/post.model.ts، src/DB/model/comment.model.ts

**ليه:** كل listActive و listActiveByPostId بيعمل full collection scan. مع داتا حقيقية ده بيبقى بطيء بشكل ملحوظ، والفرق مش هيظهر على 20 بوست.

**الحل:** index مركب على (userId, isDeleted, createdAt) للبوستات و (postId, isDeleted, createdAt) للكومنتات.

#### `src/DB/model/post.model.ts`

ضيف قبل const Post

```ts
postSchema.index({ userId: 1, isDeleted: 1, createdAt: -1 });
```

#### `src/DB/model/comment.model.ts`

ضيف قبل const Comment

```ts
commentSchema.index({ postId: 1, isDeleted: 1, createdAt: -1 });
```

### 26. راوت تجربة بيطبع الـ body

**الملفات:** src/app.ts:19

**ليه:** app.post("/") فاضل من وقت التجربة، بيطبع req.body كامل على الـ console وبيرد "OK". ده ضوضاء في اللوجات وباب مش محتاجه.

**الحل:** اتشال في ملف src/app.ts اللي في المشكلة 10. متعملش حاجة زيادة.

### 27. إعداد ioredis غلط و console.log مكان اللوجر

**الملفات:** src/pkg/cache/redis.ts:13 و 16

**ليه:** maxLoadingRetryTime مش خيار موجود في ioredis، فهو بيتجاهل بصمت. الأخطاء بتتطبع بـ console.log بدل اللوجر، وده معناه إنك مش هتشوفها في الإنتاج. و lazyConnect مع connect() من غير retry strategy معناها إن أول فشل بيقفل الاتصال للأبد.

**الحل:** استخدم الخيارات الصح، وسجّل بالـ logger.

#### `src/pkg/cache/redis.ts`

استبدل الـ constructor

```ts
  constructor(redisConfig: IRedisConfig) {
    this.client = new Redis(redisConfig.url, {
      lazyConnect: true,
      maxRetriesPerRequest: 2,
      retryStrategy: (times) => Math.min(times * 200, 3000),
    });

    this.client.on("error", (err) => {
      logger.error("Redis error", { reason: err.message });
    });

    this.client.connect().catch((err: unknown) => {
      logger.error("Redis connect failed", {
        reason: err instanceof Error ? err.message : String(err),
      });
    });
  }
```

#### `src/pkg/cache/redis.ts`

ضيف على الـ imports

```ts
import { logger } from "../log/logger.js";
```

### 28. authorization middleware مكتوب ومش مستخدم

**الملفات:** src/middleware/authorization.middelware.ts

**ليه:** الملف فيه authorization(roles) و RoleEnum فيه ADMIN، بس مفيش أي route بيستخدمهم. كود ميت بيدي إحساس زائف إن عندك صلاحيات، وأول ما تضيف route إداري ممكن تنسى تحطه.

**الحل:** لو هتضيف routes إدارية، استخدمه بالشكل ده. لو مش هتضيف، امسح الملف عشان محدش يفكر إنه مطبّق.

#### `src/modules/user/routes/user.routes.ts`

مثال استخدام لو قررت تعمل route إداري

```ts
userRouter.get(
  "/admin/all",
  auth(),
  authorization([RoleEnum.ADMIN]),
  userController.listAll,
);
```

### 29. package.json و المستودع ناقصين حاجات أساسية

**الملفات:** package.json

**ليه:** الاسم "folderStructure"، و dependency اسمها crypto (حزمة قديمة مش مستخدمة، و node:crypto هي الصح)، ومفيش engines ولا README ولا tests ولا CI. أي حد يفتح الريبو مش عارف يشغله منين.

**الحل:** نضّف الاسم والـ dependency، حدد نسخة Node، وأضف README قصير.

#### `package.json`

استبدل name و author وضيف engines، وشيل "crypto" من dependencies

```json
  "name": "social-media-app-backend",
  "author": "Abdalla Diaa",
  "engines": {
    "node": ">=20"
  },
```

#### `README.md`

ملف جديد، الحد الأدنى اللي أي حد محتاجه

```md
# Social Media App، Backend

Node.js + Express + TypeScript + MongoDB + Redis.

## Run locally

1. npm install
2. cp .env.example .dev.env and fill the values
3. npm run dev

## Scripts

- npm run dev: watch compile + run
- npm run start:prod: run compiled dist

## Needs

MongoDB Atlas, Redis, S3 bucket, Gmail app password.
Firebase is optional: set FIREBASE_SERVICE_ACCOUNT_PATH to enable push.
```

### 30. random.ts بتستخدم crypto من غير import

**الملفات:** src/utils/random/random.ts:2

**ليه:** crypto.randomUUID() شغالة على Node 19+ لأن crypto بقت global، بس على أي نسخة أقدم أو لو البيئة اتغيرت هتكسر وقت التشغيل مش وقت الـ build.

**الحل:** استوردها صريحة.

#### `src/utils/random/random.ts`

الملف كله

```ts
import { randomUUID } from "node:crypto";

export const generateRandomUUID = () => randomUUID();
```

### 31. مفيش security headers ومعالجة JSON مكسور

**الملفات:** src/app.ts

**ليه:** مفيش helmet، فمفيش security headers على أي رد. و express.json() من غير معالجة: لو العميل بعت JSON مكسور، الـ SyntaxError بيوصل للـ error handler ويرجع 500 بدل 400.

**الحل:** الاتنين اتظبطوا في ملف src/app.ts اللي في المشكلة 10: helmet + express.json، والـ error handler في المشكلة 13 بيحوّل الـ SyntaxError لـ 400. لازم تنزّل: npm i helmet


---

# التحقق النهائي

- `npx tsc --noEmit` يعدي من غير أخطاء.
- شغّل `scripts/encrypt-phones.ts` مرة واحدة على الداتابيز القديمة (الخطوة 7)، وبعدها امسحه أو سيبه في `scripts`.
- جرّب السيناريوهات دي: تسجيل، تفعيل بالإيميل، دخول، `rotate-token`، رفع صورة، إنشاء بوست، كومنت ورد على كومنت، `/post/feed`، و`/graphql` من غير توكن (لازم يرجّع 401).
- في الآخر اكتب لي قائمة بالملفات اللي اتغيرت، وسبب كل تغيير في سطر واحد.

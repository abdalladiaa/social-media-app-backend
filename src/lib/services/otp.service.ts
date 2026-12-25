import crypto from "node:crypto";
import cacheClient from "../cache/init.js";
import { emailOTPExpiresIn } from "../constants/constants.js";
import { OtpSendEmailEnum } from "../types/enum/send-email.enum.js";
import { OtpPurposeEnum } from "../types/enum/otp-purpose.enum.js";
import { sendEmailEvent } from "../notification/mail.js";
import { getEmailTemplate } from "../../utils/email/get-email-template.js";

interface CreateOtpParams {
  email: string;
  code: number;
  ttl?: number;
}

interface CreateOtpOptions {
  emailType?: OtpSendEmailEnum;
}

const otpPurposeByEmailType: Record<OtpSendEmailEnum, OtpPurposeEnum> = {
  [OtpSendEmailEnum.RESET_PASSWORD]: OtpPurposeEnum.PASSWORD_RESET,
  [OtpSendEmailEnum.TWO_STEP_VERIFICATION]:
    OtpPurposeEnum.TWO_FACTOR_AUTHENTICATION,
  [OtpSendEmailEnum.VERIFY_EMAIL]: OtpPurposeEnum.EMAIL_VERIFICATION,
  [OtpSendEmailEnum.NEW_OTP]: OtpPurposeEnum.EMAIL_VERIFICATION,
};

export class OtpService {
  async generateOtp() {
    return crypto.randomInt(100000, 1000000);
  }

  async createOtp(
    {
      email,
      code,
      ttl = emailOTPExpiresIn,
    }: CreateOtpParams,
    { emailType = OtpSendEmailEnum.NEW_OTP }: CreateOtpOptions = {},
  ) {
    const purpose = otpPurposeByEmailType[emailType];
    const result = await cacheClient.set(
      this.getOtpKey(email, purpose),
      code,
      ttl,
    );
    const emailTemplate = getEmailTemplate({ type: emailType, otp: code });

    sendEmailEvent.emit("send-email", {
      to: email,
      subject: emailTemplate.subject,
      html: emailTemplate.html,
    });

    return result;
  }

  async getOtpByEmail(
    email: string,
    purpose = OtpPurposeEnum.EMAIL_VERIFICATION,
  ) {
    return cacheClient.get(this.getOtpKey(email, purpose));
  }

  async deleteOtpByEmail(
    email: string,
    purpose = OtpPurposeEnum.EMAIL_VERIFICATION,
  ) {
    return cacheClient.del(this.getOtpKey(email, purpose));
  }

  private getOtpKey(email: string, purpose: OtpPurposeEnum) {
    return `OTP:${purpose}:${email}`;
  }

  getAttemptsKey(purpose: OtpPurposeEnum, email: string) {
    return `OTP:Attempts:${purpose}:${email}`;
  }
}

export default new OtpService();

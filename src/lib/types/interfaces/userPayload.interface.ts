import type { JwtPayload } from "jsonwebtoken";
import type { Types } from "mongoose";
import type { RoleEnum } from "../enum/user.enum.js";

export interface UserPayload extends JwtPayload {
  id: Types.ObjectId | string;
  jti: string;
  email: string;
  fullName: string | undefined;
  role:RoleEnum
}
import { UnAuthorizedException } from "../lib/error/exception.error.js";
import authError from "../modules/auth/errors/auth.error.js";
import type { RoleEnum } from "../lib/types/enum/user.enum.js";
import type { Request, response, NextFunction } from "express";

export function authorization(roles: RoleEnum[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!roles.includes(req.user?.role!))
      throw new UnAuthorizedException(authError.roleNotAllowed);

    next();
  };
}

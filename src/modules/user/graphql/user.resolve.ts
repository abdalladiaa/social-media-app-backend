import { container } from "tsyringe";
import type { UserRepository } from "../repositories/user.repo.js";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import { NotFoundException } from "../../../lib/error/exception.error.js";
import userError from "../errors/user.error.js";
import type { GraphQLResolveInfo } from "graphql";

export const userResolver = async function (
  _parent: unknown,
  args: { id: string },
  _context: unknown,
  _info: GraphQLResolveInfo,
) {
  const userRepository = container.resolve<UserRepository>(
    CONTAINER_TOKENS.repositories.userRepository,
  );
  const user = await userRepository.findById(args.id);
  if (!user) throw new NotFoundException(userError.userNotFound);
  return user;
};

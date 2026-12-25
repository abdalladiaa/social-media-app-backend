import { container } from "tsyringe";
import type { GraphQLResolveInfo } from "graphql";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import { NotFoundException } from "../../../lib/error/exception.error.js";
import type { CommentRepository } from "../repositories/comment.repo.js";

export const commentResolver = async function (
  _parent: unknown,
  args: { id: string },
  _context: unknown,
  _info: GraphQLResolveInfo,
) {
  const commentRepository = container.resolve<CommentRepository>(
    CONTAINER_TOKENS.repositories.commentRepository,
  );
  const comment = await commentRepository.findById(args.id);
  if (!comment) throw new NotFoundException("Comment not found");
  return comment;
};

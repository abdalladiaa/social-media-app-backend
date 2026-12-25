import { container } from "tsyringe";
import type { GraphQLResolveInfo } from "graphql";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import { NotFoundException } from "../../../lib/error/exception.error.js";
import type { PostRepository } from "../repositories/post.repo.js";

export const postResolver = async function (
  _parent: unknown,
  args: { id: string },
  _context: unknown,
  _info: GraphQLResolveInfo,
) {
  const postRepository = container.resolve<PostRepository>(
    CONTAINER_TOKENS.repositories.postRepository,
  );
  const post = await postRepository.findById(args.id);
  if (!post) throw new NotFoundException("Post not found");
  return post;
};

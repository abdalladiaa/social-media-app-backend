import {
  GraphQLID,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLSchema,
} from "graphql";
import { createHandler } from "graphql-http/lib/use/express";
import { GQLUserType } from "../user/graphql/user.type.js";
import { GQLPostType } from "../post/graphql/post.type.js";
import { GQLCommentType } from "../comment/graphql/comment.type.js";
import { userResolver } from "../user/graphql/user.resolve.js";
import { postResolver } from "../post/graphql/post.resolve.js";
import { commentResolver } from "../comment/graphql/comment.resolve.js";

const query = new GraphQLObjectType({
  name: "RootQuery",
  fields: {
    user: {
      type: GQLUserType,
      args: { id: { type: new GraphQLNonNull(GraphQLID) } },
      resolve: userResolver,
    },
    post: {
      type: GQLPostType,
      args: { id: { type: new GraphQLNonNull(GraphQLID) } },
      resolve: postResolver,
    },
    comment: {
      type: GQLCommentType,
      args: { id: { type: new GraphQLNonNull(GraphQLID) } },
      resolve: commentResolver,
    },
  },
});

const schema = new GraphQLSchema({ query });

export const GQLHandler = createHandler({ schema });

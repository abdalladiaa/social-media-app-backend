import {
  GraphQLBoolean,
  GraphQLID,
  GraphQLInt,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";

export const GQLCommentType = new GraphQLObjectType({
  name: "CommentQuery",
  fields: {
    id: { type: GraphQLID },
    content: { type: GraphQLString },
    userId: { type: GraphQLID },
    postId: { type: GraphQLID },
    parentId: { type: GraphQLID },
    reactionCounts: { type: GraphQLInt },
    isDeleted: { type: GraphQLBoolean },
  },
});

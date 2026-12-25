import { GraphQLBoolean, GraphQLID, GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql";

export const GQLPostType = new GraphQLObjectType({
  name: "PostQuery",
  fields: {
    id: { type: GraphQLID },
    content: { type: GraphQLString },
    attachmentPath: { type: GraphQLString },
    userId: { type: GraphQLID },
    isDeleted: { type: GraphQLBoolean },
    commentCounts: { type: GraphQLInt },
    reactionCounts: { type: GraphQLInt },
    allowsComments: { type: GraphQLBoolean },
  },
});
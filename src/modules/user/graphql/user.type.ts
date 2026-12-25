import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { GenderEnum } from "../../../lib/types/enum/user.enum.js";

export const GQLUserType = new GraphQLObjectType({
  name: "UserQuery",
  fields: {
    id: { type: GraphQLID },
    firstName: { type: GraphQLString },
    lastName: { type: GraphQLString },
    email: { type: GraphQLString },
    phone: { type: GraphQLString },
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
});

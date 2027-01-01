import mongoose, { Types } from "mongoose";
import { RequestStatusEnum } from "../../lib/types/enum/friend-request.enum.js";
import type { IFriendRequest } from "../../lib/types/interfaces/friend-request.interface.js";

const friendRequestSchema = new mongoose.Schema<IFriendRequest>(
  {
    senderId: {
      type: Types.ObjectId,
      required: true,
      ref: "User",
    },
    receiverId: {
      type: Types.ObjectId,
      required: true,
      ref: "User",
    },
    status: {
      type: Number,
      enum: RequestStatusEnum,
      default: RequestStatusEnum.PENDING,
    },
  },
  {
    timestamps: true,
  },
);
const FriendRequest =
  (mongoose.models.FriendRequest as mongoose.Model<IFriendRequest>) ||
  mongoose.model<IFriendRequest>("FriendRequest", friendRequestSchema);

export default FriendRequest;

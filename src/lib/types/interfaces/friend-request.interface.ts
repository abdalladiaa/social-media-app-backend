import type { ObjectId } from "mongoose";
import type { RequestStatusEnum } from "../enum/friend-request.enum.js";

export interface IFriendRequest {
  senderId: ObjectId | string;
  receiverId: ObjectId | string;
  status?: RequestStatusEnum;
}

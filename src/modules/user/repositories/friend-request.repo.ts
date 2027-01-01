import { injectable } from "tsyringe";
import FriendRequest from "../../../DB/model/friend-request.model.js";
import type { IFriendRequest } from "../../../lib/types/interfaces/friend-request.interface.js";
import Repository from "../../../lib/repository/repository.js";
import type { ObjectId } from "mongoose";
import { RequestStatusEnum } from "../../../lib/types/enum/friend-request.enum.js";

@injectable()
export class FriendRequestRepository extends Repository<IFriendRequest> {
  constructor() {
    super(FriendRequest);
  }

  async requestExist(senderId: string | ObjectId, receiverId: string | ObjectId) {
    return FriendRequest.findOne({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId },
      ],
      status: {
        $in: [RequestStatusEnum.PENDING, RequestStatusEnum.ACCEPTED],
      },
    });
  }

  getPendingReceived(receiverId: string | ObjectId) {
    return FriendRequest.find({
      receiverId,
      status: RequestStatusEnum.PENDING,
    })
      .populate("senderId", "firstName lastName profilePicture")
      .sort({ createdAt: -1 });
  }

  updatePendingStatus(
    requestId: string | ObjectId,
    receiverId: string | ObjectId,
    status: RequestStatusEnum.ACCEPTED | RequestStatusEnum.REJECTED,
  ) {
    return FriendRequest.findOneAndUpdate(
      {
        _id: requestId,
        receiverId,
        status: RequestStatusEnum.PENDING,
      },
      { status },
      { returnDocument: "after" },
    );
  }
}

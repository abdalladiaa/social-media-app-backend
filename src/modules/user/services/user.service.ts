import type { ICloudProvider } from "../../../lib/types/interfaces/cloud.interface.js";
import type {
  CreateFriendRequestDto,
  updateUserProfile,
  updateUserProfileDto,
  GeneratePreSignedUploadProfileDto,
  UploadProfilePictureDto,
} from "../dto/user.dto.js";
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "../../../lib/error/exception.error.js";
import userError from "../errors/user.error.js";
import { inject, injectable } from "tsyringe";
import { CONTAINER_TOKENS } from "../../../lib/constants/di-tokens.constants.js";
import type { UserRepository } from "../repositories/user.repo.js";
import type { FriendRequestRepository } from "../repositories/friend-request.repo.js";
import type { UserPayload } from "../../../lib/types/interfaces/userPayload.interface.js";
import { S3_PATHS } from "../../../lib/s3-paths/s3.paths.js";
import { RequestStatusEnum } from "../../../lib/types/enum/friend-request.enum.js";

@injectable()
export class UserService {
  constructor(
    @inject(CONTAINER_TOKENS.repositories.userRepository)
    private readonly userRepository: UserRepository,
    @inject(CONTAINER_TOKENS.repositories.friendRequestRepository)
    private readonly friendRequestRepository: FriendRequestRepository,
    @inject(CONTAINER_TOKENS.utils.cloudProvider)
    private readonly cloudProvider: ICloudProvider,
  ) {}

  getProfile = async (id: string) => {
    const userExist = await this.userRepository.findById(id);
    if (!userExist) throw new NotFoundException(userError.userNotFound);

    return userExist;
  };

  uploadProfilePicture = async (
    uploadProfilePictureDto: UploadProfilePictureDto,
  ) => {
    const { file, userId } = uploadProfilePictureDto;
    const user = await this.userRepository.findById(userId);
    if (!user) throw new NotFoundException(userError.userNotFound);

    const oldPicture = user.profilePicture;
    const key = await this.cloudProvider.uploadFile(
      file,
      S3_PATHS.userProfilePicture(userId),
    );
    const updatedUser = await this.userRepository.updateOne(
      { _id: userId },
      { profilePicture: key },
    );
    if (!updatedUser) throw new NotFoundException(userError.userNotFound);

    if (oldPicture && oldPicture !== key) {
      await this.cloudProvider.deleteFile(oldPicture);
    }

    return updatedUser;
  };

  generatePreSignedUploadProfile = async (
    fileData: GeneratePreSignedUploadProfileDto,
    user: UserPayload,
  ) => {
    const { contentType, originalname } = fileData;

    return this.cloudProvider.uploadSignedUrl({
      fileName: originalname,
      path: S3_PATHS.userProfilePicture(String(user.id)),
      contentType,
    });
  };

  getProfilePicPresigned = async (userId: string) => {
    const user = await this.userRepository.findById(userId, {
      profilePicture: 1,
    });
    if (!user) throw new NotFoundException(userError.userNotFound);
    if (!user.profilePicture) {
      throw new NotFoundException("Profile picture not found");
    }

    return this.cloudProvider.getSignedUrl(user.profilePicture);
  };

  updateUserProfile = async (
    updateUserProfileDto: updateUserProfileDto,
    userId: string,
  ) => {
    if (Object.keys(updateUserProfileDto).length === 0) {
      throw new BadRequestException("At least one field is required");
    }

    const updatedUser = await this.userRepository.updateOne(
      { _id: userId },
      updateUserProfileDto,
    );

    return updatedUser;
  };

  async search(userId: string) {
    const user = await this.userRepository.findById(userId, {
      firstName: 1,
      lastName: 1,
      profilePicture: 1,
    });
    if (!user) throw new NotFoundException(userError.userNotFound);

    return user;
  }

  async suggestionUsers(userId: string, page = 1, limit = 10) {
    return this.userRepository.getSuggestion(userId, page, limit);
  }

  async sendFriendRequest(receiverId: string, user: UserPayload) {
    const senderId = user.id.toString();

    if (receiverId === senderId) {
      throw new ConflictException("can't send request to yourself");
    }

    const isReceiverExist = await this.userRepository.findById(receiverId);
    if (!isReceiverExist) {
      throw new NotFoundException(userError.userNotFound);
    }

    const isRequestExist = await this.friendRequestRepository.requestExist(
      senderId,
      receiverId,
    );
    if (isRequestExist) {
      throw new BadRequestException("Request is already exist");
    }

    await this.friendRequestRepository.create({
      receiverId,
      senderId,
    });
  }

  async getFriendRequests(receiverId: string) {
    return this.friendRequestRepository.getPendingReceived(receiverId);
  }

  async acceptFriendRequest(requestId: string, receiverId: string) {
    const request = await this.updatePendingFriendRequestStatus(
      requestId,
      receiverId,
      RequestStatusEnum.ACCEPTED,
    );

    await this.userRepository.updateOne(
      { _id: request.receiverId },
      {
        $addToSet: {
          friends: request.senderId,
        },
      },
    );
    await this.userRepository.updateOne(
      { _id: request.senderId },
      {
        $addToSet: {
          friends: request.receiverId,
        },
      },
    );
  }

  async rejectFriendRequest(requestId: string, receiverId: string) {
    return this.updatePendingFriendRequestStatus(
      requestId,
      receiverId,
      RequestStatusEnum.REJECTED,
    );
  }

  private async updatePendingFriendRequestStatus(
    requestId: string,
    receiverId: string,
    status: RequestStatusEnum.ACCEPTED | RequestStatusEnum.REJECTED,
  ) {
    const request = await this.friendRequestRepository.updatePendingStatus(
      requestId,
      receiverId,
      status,
    );

    if (!request) {
      throw new NotFoundException(
        "Friend request not found or no longer pending",
      );
    }

    return request;
  }
}

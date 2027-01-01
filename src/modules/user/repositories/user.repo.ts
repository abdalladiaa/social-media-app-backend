import type { HydratedDocument, ProjectionType } from "mongoose";
import User from "../../../DB/model/user.model.js";
import type { IUser } from "../../../lib/types/interfaces/user.interface.js";
import Repository from "../../../lib/repository/repository.js";
import { injectable } from "tsyringe";
import { getSkip } from "../../../utils/pagination/getSkip.js";

@injectable()
export class UserRepository extends Repository<IUser> {
  constructor() {
    super(User);
  }
  async findByEmail(
    email: string,
    projection?: ProjectionType<IUser>,
  ): Promise<HydratedDocument<IUser> | null> {
    return this.findOne({ email }, projection);
  }

  async updateByEmail(email: string, updateData: Partial<IUser>) {
    return this.updateOne({ email }, updateData);
  }

  async getSuggestion(userId:string , page: number = 1, limit: number = 5) {
    return await User.find({
      _id: { $ne: userId },
    })
      .select("firstName lastName profilePicture")
      .skip(getSkip(page, limit))
      .limit(limit);
  }
}


export const S3_PATHS = {
  userProfilePicture: (userId: string) =>
    `/users/${userId}/profilePicture`,
  post: (userId: string) => `/posts/${userId}`,
};

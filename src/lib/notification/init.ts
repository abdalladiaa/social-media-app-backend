import { FirebaseProvider } from "../../pkg/notification/firebase.js";
import { NodeMailerProvider } from "../../pkg/notification/nodeMailer.js";
import config from "../config/config.js";


const serviceAccountPath = "./src/lib/config/firebase-serviceAccount.json"

export const nodeMailerProvider = new NodeMailerProvider({
  user: config.nodeMailer.email,
  pass: config.nodeMailer.password,
  fromName: "Social Media App",
  fromEmail: config.nodeMailer.email,
  service: "gmail",
});

export const firebaseProvider = new FirebaseProvider(
  serviceAccountPath,
);


import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { doc, getDoc } from "firebase/firestore";

import { auth, db } from "@/lib/firebase";

export async function loginAdmin(
  email: string,
  password: string
) {
  try {
    // Step 1: Authenticate with Firebase Authentication
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );

    // Step 2: Retrieve admin details from Firestore
    const adminRef = doc(db, "admins", credential.user.uid);
    const adminSnapshot = await getDoc(adminRef);

    // Step 3: Verify that the admin exists and is active
    if (
      !adminSnapshot.exists() ||
      adminSnapshot.data().isActive !== true
    ) {
      throw new Error(
        "Access denied. This account is not an active administrator."
      );
    }

    // Step 4: Return admin details
    return {
      uid: credential.user.uid,
      email: credential.user.email,
      ...adminSnapshot.data(),
    };
  } catch (error) {
    // Do not retain a Firebase session after failed authorization
    await signOut(auth).catch(console.error);
    throw error;
  }
}

export async function logoutAdmin() {
  await signOut(auth);
}

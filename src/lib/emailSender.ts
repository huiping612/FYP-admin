import "server-only";
import nodemailer from "nodemailer";

type InvitationEmail = {
  to: string;
  adminName: string;
  role: "admin" | "super_admin";
  invitationLink: string;
};

export async function sendInvitationEmail({
  to,
  adminName,
  role,
  invitationLink,
}: InvitationEmail) {
  const gmailUser = process.env.AUTH_EMAIL;
  const gmailPassword = process.env.AUTH_PASS;

  if (!gmailUser || !gmailPassword) {
    throw new Error("Gmail SMTP is not configured.");
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { 
      user: gmailUser,
      pass: gmailPassword,
    },
  });

  const result = await transporter.sendMail({
    from: {
      name: "Trash Hunt Administration",
      address: gmailUser,
    },
    to,
    subject: "Invitation to Trash Hunt Administration",
    text: [
      `Hello ${adminName},`,
      "",
      "You have been invited to join the Trash Hunt Admin Website.",
      "",
      `Role: ${role === "super_admin" ? "Super Admin" : "Administrator"}`,
      "",
      "Click the following link to accept your invitation:",
      invitationLink,
      "",
      "This invitation expires in 48 hours.",
      "",
      "If you did not request this invitation, please ignore this email.",
      "",
      "Trash Hunt Administration",
    ].join("\n"),
  });

  if (!result.accepted.includes(to)) {
    throw new Error("Recipient was not accepted by the SMTP server.");
  }

  return {
    messageId: result.messageId,
  };
}

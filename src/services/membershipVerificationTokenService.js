import { Member } from "../models/member.Model.js";
import {
  decryptVerificationToken,
  encryptVerificationToken,
  generateVerificationToken,
  hashVerificationToken,
} from "../utils/membershipVerification.js";

export const ensureMemberVerificationToken = async (member) => {
  if (
    member.membershipVerificationTokenEnc &&
    !member.membershipVerificationTokenRevokedAt
  ) {
    try {
      const raw = decryptVerificationToken(
        member.membershipVerificationTokenEnc,
      );
      return raw;
    } catch {
      // fall through to rotate
    }
  }

  const rawToken = generateVerificationToken();
  const tokenHash = hashVerificationToken(rawToken);

  member.membershipVerificationTokenHash = tokenHash;
  member.membershipVerificationTokenEnc = encryptVerificationToken(rawToken);
  member.membershipVerificationTokenIssuedAt = new Date();
  member.membershipVerificationTokenRevokedAt = null;

  await member.save();

  return rawToken;
};

export const findMemberByVerificationToken = async (rawToken) => {
  const tokenHash = hashVerificationToken(rawToken);

  return Member.findOne({
    membershipVerificationTokenHash: tokenHash,
    membershipVerificationTokenRevokedAt: null,
  })
    .populate("state", "nameEn nameHi")
    .populate("district", "nameEn nameHi")
    .populate("prakoshth", "nameEn nameHi");
};
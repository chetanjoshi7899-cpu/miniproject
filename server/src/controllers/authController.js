const crypto = require('crypto');
const User = require('../models/User');
const Staff = require('../models/Staff');
const ActivityLog = require('../models/ActivityLog');
const { signToken } = require('../middleware/auth');
const { logActivity } = require('../utils/activityLogger');
const { sendEmail } = require('../utils/emailService');

function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter.';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number.';
  }
  return null;
}

function formatSafeUser(user, staffProfile = null) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    staffProfile: staffProfile
      ? {
          id: staffProfile._id,
          employeeId: staffProfile.employeeId,
          designation: staffProfile.designation,
          department: staffProfile.department,
        }
      : null,
  };
}
exports.register = async (req, res, next) => {
  let createdUser = null;

  try {
    const { name, email, password, phone = '', address = '' } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email, and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address.',
      });
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');

    const hashedVerificationToken = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');

    const passwordHash = await User.hashPassword(password);

    createdUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: String(phone).trim(),
      address: String(address).trim(),
      role: 'citizen',
      isEmailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verificationLink =
      `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;

    await sendEmail({
      to: normalizedEmail,
      subject: 'Verify your CivicLens account',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Welcome to CivicLens!</h2>
          <p>Hello ${name.trim()},</p>
          <p>Please verify your email address by clicking the button below.</p>
          <a href="${verificationLink}"
             style="display:inline-block;padding:12px 24px;
             background:#2563eb;color:white;text-decoration:none;
             border-radius:6px;">
            Verify Email
          </a>
          <p>This link expires in 24 hours.</p>
          <p>If you did not create this account, please ignore this email.</p>
        </div>
      `,
    });

    await logActivity({
      actor: createdUser._id,
      actorName: createdUser.name,
      actorRole: createdUser.role,
      actionType: 'REGISTER',
      targetType: 'User',
      targetId: createdUser._id,
      summary: `New citizen account registered (${createdUser.email})`,
      req,
    });

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
      emailVerificationRequired: true,
    });
  } catch (err) {
    if (createdUser) {
      await User.findByIdAndDelete(createdUser._id).catch(() => {});
    }

    next(err);
  }
};
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        message: 'Verification token is required.',
      });
    }

    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationToken +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({
        message: 'Verification link is invalid or has expired.',
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;

    await user.save();

    res.json({
      message: 'Email verified successfully! You can now log in.',
    });
  } catch (err) {
    next(err);
  }
};
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: user.blockReason
          ? `Account suspended: ${user.blockReason}`
          : 'Your account has been deactivated. Please contact support.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.isEmailVerified === false) {
  return res.status(403).json({
    message: 'Please verify your email address before logging in.',
    emailVerificationRequired: true,
  });
}

    user.lastLoginAt = new Date();
    await user.save();

    let staffProfile = null;
    if (user.role === 'staff') {
      staffProfile = await Staff.findOne({ user: user._id }).populate('department', 'name code');
    }

    await logActivity({
      actor: user._id,
      actorName: user.name,
      actorRole: user.role,
      actionType: user.role === 'admin' ? 'ADMIN_LOGIN' : 'LOGIN',
      targetType: 'User',
      targetId: user._id,
      summary: `${user.role.toUpperCase()} signed in (${user.email})`,
      req,
    });

    const token = signToken(user);
    res.json({
      message: 'Login successful.',
      token,
      user: formatSafeUser(user, staffProfile),
    });
  } catch (err) {
    next(err);
  }
};

exports.adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Administrator email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. This portal is restricted to authorized administrators.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Administrator account is deactivated.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid administrator credentials.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    await logActivity({
      actor: user._id,
      actorName: user.name,
      actorRole: 'admin',
      actionType: 'ADMIN_LOGIN',
      targetType: 'User',
      targetId: user._id,
      summary: `Administrator authenticated via Admin Portal (${user.email})`,
      req,
    });

    const token = signToken(user);
    res.json({
      message: 'Administrator authentication successful.',
      token,
      user: formatSafeUser(user),
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    let staffProfile = null;
    if (req.user.role === 'staff') {
      staffProfile = await Staff.findOne({ user: req.user._id }).populate('department', 'name code');
    }
    res.json({ user: formatSafeUser(req.user, staffProfile) });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    if (name !== undefined && String(name).trim().length < 2) {
      return res.status(400).json({ message: 'Name must be at least 2 characters.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    if (name !== undefined) user.name = String(name).trim();
    if (phone !== undefined) user.phone = String(phone).trim();
    if (address !== undefined) user.address = String(address).trim();
    await user.save();

    let staffProfile = null;
    if (user.role === 'staff') {
      staffProfile = await Staff.findOne({ user: user._id }).populate('department', 'name code');
    }

    await logActivity({
      actor: user._id,
      actorName: user.name,
      actorRole: user.role,
      actionType: 'PROFILE_UPDATE',
      targetType: 'User',
      targetId: user._id,
      summary: `${user.name} updated profile details`,
      req,
    });

    res.json({
      message: 'Profile updated successfully.',
      user: formatSafeUser(user, staffProfile),
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new passwords are required.' });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from your current password.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();

    await logActivity({
      actor: user._id,
      actorName: user.name,
      actorRole: user.role,
      actionType: 'PASSWORD_CHANGE',
      targetType: 'User',
      targetId: user._id,
      summary: `${user.name} changed account password`,
      req,
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

exports.getMyActivity = async (req, res, next) => {
  try {
    const activities = await ActivityLog.find({ actor: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40)
      .lean();
    res.json({ activities });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email address is required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+resetToken +resetTokenExpires'
    );

    if (!user) {
      return res.json({
        message: 'If an account matches that email, a verification reset code has been generated.',
      });
    }

    const resetCode = String(crypto.randomInt(100000, 999999));
    user.resetToken = resetCode;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const responsePayload = {
      message: 'Password reset code generated (valid for 15 minutes).',
    };

    if (process.env.NODE_ENV !== 'production') {
      responsePayload.devResetCode = resetCode;
    }

    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { email, resetCode, newPassword } = req.body;
    if (!email || !resetCode || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required.' });
    }

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
      '+resetToken +resetTokenExpires'
    );
    if (
      !user ||
      !user.resetToken ||
      user.resetToken !== String(resetCode).trim() ||
      !user.resetTokenExpires ||
      user.resetTokenExpires < new Date()
    ) {
      return res.status(400).json({ message: 'Invalid or expired password reset code.' });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.resetToken = null;
    user.resetTokenExpires = null;
    await user.save();

    await logActivity({
      actor: user._id,
      actorName: user.name,
      actorRole: user.role,
      actionType: 'PASSWORD_CHANGE',
      targetType: 'User',
      targetId: user._id,
      summary: `${user.name} completed password reset`,
      req,
    });

    res.json({ message: 'Password has been reset successfully. You may now log in.' });
  } catch (err) {
    next(err);
  }
};

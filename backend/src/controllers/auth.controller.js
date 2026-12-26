import { User } from '../models/User.js';
import { signToken, setTokenCookie, clearTokenCookie } from '../utils/tokens.js';
import { USER_ROLES } from '../constants/index.js';

export async function register(req, res, next) {
  try {
    const { email, password, firstName, lastName, isHost } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: { code: 'USER_EXISTS', message: 'An account with this email already exists.' },
      });
    }

    const passwordHash = await User.hashPassword(password);
    const user = new User({
      email,
      passwordHash,
      firstName,
      lastName,
      isHost: Boolean(isHost),
      role: isHost ? USER_ROLES.HOST : USER_ROLES.GUEST,
      isEmailVerified: true, // Auto-verify in development
    });

    await user.save();

    const token = signToken(user);
    setTokenCookie(res, token);

    return res.status(201).json({
      success: true,
      data: {
        user,
        token,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }

    const token = signToken(user);
    setTokenCookie(res, token);

    return res.status(200).json({
      success: true,
      data: {
        user,
        token,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res) {
  clearTokenCookie(res);
  return res.status(200).json({
    success: true,
    data: { message: 'Logged out successfully.' },
  });
}

export async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    data: { user: req.user },
  });
}

export async function becomeHost(req, res, next) {
  try {
    const user = req.user;
    user.isHost = true;
    if (user.role !== USER_ROLES.ADMIN) {
      user.role = USER_ROLES.HOST;
    }
    await user.save();

    const token = signToken(user);
    setTokenCookie(res, token);

    return res.status(200).json({
      success: true,
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
}

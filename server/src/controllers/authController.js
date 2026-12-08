const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { issueOtp, isOtpMatch, MAX_ATTEMPTS, RESEND_COOLDOWN_MS } = require('../services/otpService');

const dns = require('dns').promises;

const BLOCKED = ['example.com', 'example.org', 'example.net', 'test.com', 'domain.com', 'email.com', 'fake.com', 'abc.com'];
const emailOk = (e) =>
     /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(e) && !e.includes('..') &&
     !BLOCKED.includes(e.split('@')[1].toLowerCase());

// Accepts 3001234567, 03001234567 or +923001234567, always returns the 10 digits
const normalizePhone = (p) => String(p || '').replace(/[\s-]/g, '').replace(/^(\+92|0092|92|0)/, '');
const phoneOk = (p) => /^3[0-4]\d{8}$/.test(p);

async function canReceiveMail(domain) {
     try {
          const mx = await dns.resolveMx(domain);
          return mx.some((r) => r.exchange && r.exchange !== '.');
     } catch (err) {
          return !['ENOTFOUND', 'ENODATA'].includes(err.code); // allow on network errors
     }
}

const signToken = (u) =>
     jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (u) => ({
     id: u._id, fullName: u.fullName, email: u.email, phone: u.phone, role: u.role,
});

// POST /api/auth/signup
exports.signup = async (req, res) => {
     const { fullName, password, role } = req.body;

     if ([fullName, req.body.email, req.body.phone, password, role].some((v) => typeof v !== 'string' || !v.trim()))
          return res.status(400).json({ message: 'All fields are required' });

     const email = req.body.email.trim().toLowerCase();
     const phone = normalizePhone(req.body.phone);

     if (!emailOk(email))
          return res.status(400).json({ message: 'Enter a real email address' });
     if (!(await canReceiveMail(email.split('@')[1])))
          return res.status(400).json({ message: 'That email domain cannot receive mail' });
     if (!phoneOk(phone))
          return res.status(400).json({ message: 'Enter a valid Pakistani mobile number' });
     if (password.length < 8)
          return res.status(400).json({ message: 'Password must be at least 8 characters' });
     if (!User.ROLES.includes(role))
          return res.status(400).json({ message: 'Invalid role' });

     const exists = await User.findOne({ $or: [{ email }, { phone }] });
     if (exists) return res.status(409).json({ message: 'Email or phone already registered' });

     const passwordHash = await bcrypt.hash(password, 10);
     const user = await User.create({ fullName: fullName.trim(), email, phone, passwordHash, role });

     const otp = await issueOtp(user);

     const body = { message: 'Account created. OTP sent.', userId: user._id, phone: user.phone, email: user.email };
     if (process.env.NODE_ENV === 'development') body.devOtp = otp;
     res.status(201).json(body);
};

// POST /api/auth/verify-otp   body: { userId, otp }
exports.verifyOtp = async (req, res) => {
     const { userId, otp } = req.body;
     if (!userId || typeof otp !== 'string' || !/^\d{6}$/.test(otp))
          return res.status(400).json({ message: 'userId and a 6-digit otp are required' });

     const user = await User.findById(userId).select('+otpHash');
     if (!user) return res.status(400).json({ message: 'Invalid request' });
     if (user.isVerified) return res.status(400).json({ message: 'Account already verified' });
     if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date())
          return res.status(400).json({ message: 'OTP expired. Request a new one.' });
     if (user.otpAttempts >= MAX_ATTEMPTS)
          return res.status(429).json({ message: 'Too many attempts. Request a new OTP.' });

     if (!isOtpMatch(user, otp)) {
          user.otpAttempts += 1;
          await user.save();
          return res.status(400).json({ message: 'Incorrect OTP' });
     }

     user.isVerified = true;
     user.otpHash = undefined;
     user.otpExpiresAt = undefined;
     user.otpAttempts = 0;
     await user.save();

     res.json({ message: 'Phone verified', token: signToken(user), user: publicUser(user) });
};

// POST /api/auth/resend-otp   body: { userId }
exports.resendOtp = async (req, res) => {
     const { userId } = req.body;
     if (!userId) return res.status(400).json({ message: 'userId is required' });

     const user = await User.findById(userId);
     if (!user) return res.status(400).json({ message: 'Invalid request' });
     if (user.isVerified) return res.status(400).json({ message: 'Account already verified' });

     if (user.otpLastSentAt && Date.now() - user.otpLastSentAt.getTime() < RESEND_COOLDOWN_MS)
          return res.status(429).json({ message: 'Please wait a minute before requesting another OTP' });

     const otp = await issueOtp(user);
     const body = { message: 'OTP sent again' };
     if (process.env.NODE_ENV === 'development') body.devOtp = otp;
     res.json(body);
};

// POST /api/auth/login   body: { identifier, password }  (identifier = email or phone)
exports.login = async (req, res) => {
     const { identifier, email, phone, password } = req.body;
     const id = String(identifier || email || phone || '').trim();
     if (!id || typeof password !== 'string' || !password)
          return res.status(400).json({ message: 'Email or phone and password are required' });

     const query = id.includes('@')
          ? { email: id.toLowerCase() }
          : { phone: normalizePhone(id) };

     const user = await User.findOne(query).select('+passwordHash');
     const ok = user && (await bcrypt.compare(password, user.passwordHash));
     if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

     if (!user.isVerified)
          return res.status(403).json({ message: 'Please verify your phone first', userId: user._id });

     res.json({ message: 'Login successful', token: signToken(user), user: publicUser(user) });
};

// GET /api/auth/me   (needs a token)
exports.me = async (req, res) => res.json({ user: publicUser(req.user) });
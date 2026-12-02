const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../config/db');

const loginSchema = z.object({
  username: z.string().min(1, 'Username atau email wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});

const registerSchema = z.object({
  full_name: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  username: z.string().min(3, 'Username minimal 3 karakter'),
  email: z.string().email('Format email tidak valid'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

exports.login = async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0].message,
      });
    }

    const { username, password } = parsed.data;
    const user = await prisma.users.findFirst({
      where: {
        OR: [{ username }, { email: username }],
      },
    });

    if (!user || user.status !== 'Aktif') {
      return res.status(401).json({
        success: false,
        message: 'Username/email atau password salah, atau akun Nonaktif.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Username/email atau password salah.',
      });
    }

    const token = jwt.sign(
      { id: user.user_id, username: user.username, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      success: true,
      message: 'Login berhasil!',
      data: {
        token,
        user: {
          user_id: user.user_id,
          full_name: user.full_name,
          username: user.username,
          email: user.email,
          role: user.role,
          role_label: user.role_label,
          branch_name: user.branch_name,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
      error: error.message,
    });
  }
};

exports.register = async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0].message,
      });
    }

    const { full_name, username, email, password } = parsed.data;
    const existing = await prisma.users.findFirst({
      where: { OR: [{ username }, { email }] },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah terdaftar.',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const newUser = await prisma.users.create({
      data: {
        full_name,
        username,
        email,
        password_hash,
        role: 'warehouse',
        role_label: 'Admin Gudang',
        status: 'Aktif',
      },
      select: {
        user_id: true,
        full_name: true,
        username: true,
        email: true,
        role: true,
        role_label: true,
        status: true,
        created_at: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil! Silakan login.',
      data: newUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
      error: error.message,
    });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = await prisma.users.findUnique({
      where: { user_id: req.user.id },
      select: {
        user_id: true,
        full_name: true,
        username: true,
        email: true,
        phone_number: true,
        role: true,
        role_label: true,
        branch_name: true,
        active_location: true,
        status: true,
      },
    });

    return res.json({
      success: true,
      message: 'Profil pengguna berhasil diambil.',
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
      error: error.message,
    });
  }
};
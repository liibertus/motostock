const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const prisma = require('../config/db');

const ROLE_LABELS = {
  admin: 'Admin Utama',
  warehouse: 'Admin Gudang',
  cashier: 'Kasir Operasional',
};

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

const updateProfileSchema = z.object({
  full_name: z.string().min(2, 'Nama lengkap minimal 2 karakter'),
  username: z.string().min(3, 'Username minimal 3 karakter'),
  email: z.string().email('Format email tidak valid').optional().or(z.literal('')),
  phone_number: z.string().optional().nullable(),
  branch_name: z.string().min(2, 'Nama cabang/gudang wajib diisi'),
  role: z.enum(['admin', 'warehouse', 'cashier']).optional(),
  avatar_url: z.string().optional().nullable(),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
  new_password: z.string().min(6, 'Kata sandi baru minimal 6 karakter'),
});

exports.login = async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const { username, password } = parsed.data;
    const user = await prisma.users.findFirst({
      where: { OR: [{ username }, { email: username }] },
    });

    if (!user || user.status !== 'Aktif') {
      return res.status(401).json({
        success: false,
        message: 'Username/email atau password salah, atau akun Nonaktif.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Username/email atau password salah.' });
    }

    await prisma.user_activity_logs.create({
      data: {
        user_id: user.user_id,
        activity_type: 'login',
        description: `Login sukses dari ${user.active_location || 'Padang'} (WIB)`,
        location: `${user.active_location || 'Padang'} (WIB)`,
        created_at: new Date(),
      },
    });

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
          phone_number: user.phone_number,
          role: user.role,
          role_label: user.role_label,
          branch_name: user.branch_name,
          active_location: user.active_location,
          status: user.status,
          avatar_url: user.avatar_url || null,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.register = async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const { full_name, username, email, password } = parsed.data;
    const existing = await prisma.users.findFirst({
      where: { OR: [{ username }, { email }] },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'Username atau email sudah terdaftar.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const newUser = await prisma.users.create({
      data: {
        full_name,
        username,
        email,
        password_hash,
        role: 'warehouse',
        role_label: ROLE_LABELS.warehouse,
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
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  try {
    const userId = req.user.id;
    const [user, trxCount, returnCount, activities] = await Promise.all([
      prisma.users.findUnique({
        where: { user_id: userId },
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
          avatar_url: true,
        },
      }),
      prisma.transactions.count({ where: { user_id: userId } }),
      prisma.returns.count({ where: { user_id: userId } }),
      prisma.user_activity_logs.findMany({
        where: { user_id: userId },
        orderBy: { activity_id: 'desc' },
        take: 5,
      }),
    ]);

    return res.json({
      success: true,
      message: 'Profil pengguna berhasil diambil.',
      data: {
        ...user,
        quick_stats: {
          transactions_count: trxCount,
          returns_count: returnCount,
          active_location: user?.active_location || 'Padang',
        },
        recent_activities: activities,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const userId = req.user.id;
    const { full_name, username, email, phone_number, branch_name, role, avatar_url } = parsed.data;

    const currentUser = await prisma.users.findUnique({
      where: { user_id: userId },
      select: { role: true },
    });

    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const duplicate = await prisma.users.findFirst({
      where: {
        AND: [
          { user_id: { not: userId } },
          { OR: [{ username }, ...(email ? [{ email }] : [])] },
        ],
      },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah digunakan oleh akun lain.',
      });
    }

    // Hanya admin yang boleh mengubah role; non-admin tetap memakai role aslinya
    const effectiveRole =
      req.user.role === 'admin' && role ? role : currentUser.role;

    const updateData = {
      full_name,
      username,
      email: email || null,
      phone_number: phone_number || null,
      branch_name,
      role: effectiveRole,
      role_label: ROLE_LABELS[effectiveRole],
    };

    if (avatar_url !== undefined) {
      updateData.avatar_url = avatar_url || null;
    }

    const updated = await prisma.users.update({
      where: { user_id: userId },
      data: updateData,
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
        avatar_url: true,
      },
    });

    await prisma.user_activity_logs.create({
      data: {
        user_id: userId,
        activity_type: 'profile',
        description: `Memperbarui profil & foto akun (${ROLE_LABELS[effectiveRole]})`,
        location: `${updated.active_location || 'Padang'} (WIB)`,
        created_at: new Date(),
      },
    });

    return res.json({
      success: true,
      message: 'Perubahan profil berhasil disimpan.',
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/auth/password
exports.changePassword = async (req, res) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const userId = req.user.id;
    const { current_password, new_password } = parsed.data;

    const user = await prisma.users.findUnique({ where: { user_id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const isMatch = await bcrypt.compare(current_password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Kata sandi saat ini salah.' });
    }

    const password_hash = await bcrypt.hash(new_password, 10);
    await prisma.users.update({
      where: { user_id: userId },
      data: { password_hash },
    });

    await prisma.user_activity_logs.create({
      data: {
        user_id: userId,
        activity_type: 'profile',
        description: 'Memperbarui kata sandi akun',
        location: `${user.active_location || 'Padang'} (WIB)`,
        created_at: new Date(),
      },
    });

    return res.json({
      success: true,
      message: 'Kata sandi berhasil diperbarui.',
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};